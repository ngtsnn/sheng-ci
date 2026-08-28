#!/usr/bin/env bash
# Sheng Ci - Penpot MCP setup, REMOTE mode.
# Avoids npx/pnpm/esbuild/sharp entirely (see penpot/penpot#9947).
# Run in Terminal on macOS. Nothing stays running afterwards.

set -euo pipefail

CONFIG="$HOME/Library/Application Support/Claude/claude_desktop_config.json"
DOMAIN="${PENPOT_DOMAIN:-design.penpot.app}"

printf '\n=== Penpot MCP - remote mode ===\n\n'

if [ ! -f "$CONFIG" ]; then
  printf '! Not found: %s\n' "$CONFIG"
  printf '  Is the Claude desktop app installed? Aborting.\n'
  exit 1
fi

printf 'First, in Penpot: Your account -> Integrations -> MCP Server\n'
printf '  - turn the Status toggle ON\n'
printf '  - generate a key (it is shown ONCE - copy it now)\n\n'
printf 'Paste the key below. Input is hidden and is not written to your\n'
printf 'shell history or passed on any command line.\n\n'
printf 'Penpot MCP key: '
IFS= read -rs PENPOT_MCP_KEY
printf '\n\n'

if [ -z "${PENPOT_MCP_KEY:-}" ]; then
  printf '! No key entered. Aborting, config untouched.\n'
  exit 1
fi
export PENPOT_MCP_KEY
export PENPOT_DOMAIN="$DOMAIN"

BACKUP="$CONFIG.backup.$(date +%Y%m%d-%H%M%S)"
cp "$CONFIG" "$BACKUP"
chmod 600 "$BACKUP"
printf 'backup: %s\n' "$BACKUP"

python3 - "$CONFIG" <<'PY'
import json, os, re, sys
from urllib.parse import quote

def redact(s):
    return re.sub(r'(userToken=)[^&\s"]+', r'\1***', str(s))

path = sys.argv[1]
key = os.environ["PENPOT_MCP_KEY"].strip()
domain = os.environ.get("PENPOT_DOMAIN", "design.penpot.app")
url = "https://%s/mcp/stream?userToken=%s" % (domain, quote(key, safe=""))

try:
    with open(path) as f:
        cfg = json.load(f)
except json.JSONDecodeError as e:
    sys.exit("! Config is not valid JSON (%s). Not touching it." % e)

servers = cfg.setdefault("mcpServers", {})
old = servers.get("penpot")
servers["penpot"] = {"command": "npx", "args": ["-y", "mcp-remote", url]}

with open(path, "w") as f:
    json.dump(cfg, f, indent=2)
    f.write("\n")

if old is None:
    print("added penpot -> https://%s/mcp/stream?userToken=***" % domain)
else:
    print("replaced existing penpot entry")
    print("  was: %s" % redact(" ".join(map(str, old.get("args", [])))))
    print("  now: https://%s/mcp/stream?userToken=***" % domain)
print("servers now: " + ", ".join(sorted(servers)))
PY

unset PENPOT_MCP_KEY
chmod 600 "$CONFIG"

cat <<'NEXT'

config permissions set to owner-only (chmod 600)

NOTE: the key is now stored in plain text in that config file. Treat it
like a password - do not commit it, share it, or paste it into a chat.
Revoke and regenerate it from Penpot's Integrations page if it leaks.

Remaining steps, in this order:

  1. In Penpot, open the design file for Epic 1
  2. File -> MCP Server -> Connect
     (this connects the plugin to the current file - keep it connected)
  3. Quit and reopen the Claude desktop app
  4. Start a NEW session - connectors only attach when a session starts

Remote mode note: import_image from local paths is unavailable, and
export_shape cannot write to local file paths. Neither matters for
tokens, typography or layout work.

NEXT