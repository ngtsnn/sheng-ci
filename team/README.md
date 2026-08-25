# Sheng Ci team — canonical sources

Everything a human should edit lives here. The per-tool directories (`.claude/`, `.codex/`, `.agents/`) are generated or symlinked from this one.

```
team/
├── roles/                 canonical role charters (7) — EDIT THESE
├── skills/                canonical workflows (3) — read directly by both tools
├── tools/sync-agents.py   generator + drift check
└── .claude-plugin/        manifest, for packaging the Cowork plugin
```

## Role charters — `roles/*.md`

Flat frontmatter plus a markdown charter body. Flat means one `key: value` per line and no nesting, so the generator needs no YAML dependency.

| Key | Used by | Purpose |
|---|---|---|
| `name` | both | Agent identifier, kebab-case |
| `role` | humans | Readable role label |
| `description` | both | When to invoke this role, and when not to |
| `claude_tools` | Claude Code | Tool allowlist |
| `claude_model` | Claude Code | Optional model override |
| `codex_sandbox` | Codex | `read-only` or `workspace-write` |
| `codex_effort` | Codex | `low` / `medium` / `high` |
| `codex_model` | Codex | Optional model override |

Everything below the frontmatter becomes the agent's system prompt — `tools:`/body in Claude Code, `developer_instructions` in Codex.

Note the tool-scoping asymmetry: Claude Code takes a per-agent tool allowlist, while Codex constrains agents with a sandbox mode and inherits the parent's tool policy. `claude_tools` and `codex_sandbox` are the two halves of the same intent, and both should be set.

## Regenerating

```bash
python3 team/tools/sync-agents.py           # write .claude/agents/ and .codex/agents/
python3 team/tools/sync-agents.py --check   # exit 1 if generated files have drifted
```

Commit the generated files. Neither teammate should have to run a script just to use the repo.

## Workflows — `skills/*/SKILL.md`

No generation needed. Both tools read `SKILL.md` with `name` and `description` frontmatter, and both reach this directory through a symlink:

- `.claude/skills` → `../team/skills`
- `.agents/skills` → `../team/skills`

Add a skill here and both tools see it. If a tool ever stops following the directory symlink, replace the link with a copy — the file format itself is genuinely shared.

## Packaging as a Cowork plugin

The plugin layout wants `agents/` and `skills/` at its root alongside `.claude-plugin/plugin.json`:

```bash
rm -rf /tmp/sc-plugin && mkdir -p /tmp/sc-plugin
cp -R team/.claude-plugin /tmp/sc-plugin/
cp -R team/skills         /tmp/sc-plugin/
mkdir -p /tmp/sc-plugin/agents && cp .claude/agents/*.md /tmp/sc-plugin/agents/
cp team/README.md /tmp/sc-plugin/
(cd /tmp/sc-plugin && zip -qr ~/Desktop/sheng-ci-team.plugin .)
```

