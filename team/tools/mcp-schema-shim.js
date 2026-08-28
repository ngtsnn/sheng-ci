#!/usr/bin/env node
/*
 * mcp-schema-shim — strip draft-07 `outputSchema` from an MCP server's tool list.
 *
 * Why: Claude's MCP client rejects any tool whose `outputSchema` declares the
 * draft-07 dialect ("unsupported dialect ... supports JSON Schema 2020-12 only").
 * The rejection is client-side and happens BEFORE dispatch, so every such tool is
 * dead. A tool with no outputSchema has nothing to validate, so it keeps working —
 * which is exactly why clickup_get_task still functions while the rest do not.
 *
 * This sits between the client and the real server, forwards all JSON-RPC verbatim,
 * and deletes `outputSchema` from tools/list responses. Tool results still arrive as
 * normal text content.
 *
 * Usage:  node mcp-schema-shim.js <real-command> [args...]
 * Example config entry:
 *   "clickup": {
 *     "command": "node",
 *     "args": ["/ABSOLUTE/PATH/mcp-schema-shim.js",
 *              "npx", "-y", "mcp-remote", "https://mcp.clickup.com/mcp"]
 *   }
 *
 * Env:
 *   SHIM_KEEP_STRUCTURED=1  keep `structuredContent` on results (default: dropped,
 *                           since some clients reject it when no outputSchema exists)
 *   SHIM_DEBUG=1            log what was stripped, to stderr
 */

const { spawn } = require('node:child_process');

const [cmd, ...args] = process.argv.slice(2);
if (!cmd) {
  console.error('mcp-schema-shim: no command given');
  process.exit(2);
}

const KEEP_STRUCTURED = process.env.SHIM_KEEP_STRUCTURED === '1';
const DEBUG = process.env.SHIM_DEBUG === '1';
const log = (...a) => DEBUG && console.error('[shim]', ...a);

const child = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'] });
child.on('error', (e) => { console.error('[shim] spawn failed:', e.message); process.exit(1); });
child.on('exit', (code) => process.exit(code ?? 0));

// Request ids whose responses we need to rewrite.
const toolsListIds = new Set();
const toolCallIds = new Set();

function transform(msg) {
  if (!msg || typeof msg !== 'object') return msg;

  // Requests flowing client -> server: remember what we asked for.
  if (typeof msg.method === 'string' && msg.id !== undefined) {
    if (msg.method === 'tools/list') toolsListIds.add(msg.id);
    else if (msg.method === 'tools/call') toolCallIds.add(msg.id);
    return msg;
  }

  // Responses flowing server -> client.
  if (msg.id === undefined || !msg.result) return msg;

  if (toolsListIds.has(msg.id)) {
    toolsListIds.delete(msg.id);
    const tools = msg.result.tools;
    if (Array.isArray(tools)) {
      let n = 0;
      for (const t of tools) {
        if (t && t.outputSchema !== undefined) { delete t.outputSchema; n++; }
      }
      log(`stripped outputSchema from ${n}/${tools.length} tools`);
    }
  } else if (toolCallIds.has(msg.id)) {
    toolCallIds.delete(msg.id);
    if (!KEEP_STRUCTURED && msg.result.structuredContent !== undefined) {
      delete msg.result.structuredContent;
      log('dropped structuredContent from a tool result');
    }
  }
  return msg;
}

/** Newline-delimited JSON pump. Non-JSON lines pass through untouched. */
function pump(src, dst) {
  let buf = '';
  src.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 1);
      if (!line.trim()) { dst.write('\n'); continue; }
      let out = line;
      try {
        out = JSON.stringify(transform(JSON.parse(line)));
      } catch {
        // Not JSON (a log line, a partial frame we can't parse) — forward as-is.
      }
      dst.write(out + '\n');
    }
  });
  src.on('end', () => { if (buf) dst.write(buf); });
}

pump(process.stdin, child.stdin);   // client -> server
pump(child.stdout, process.stdout); // server -> client
