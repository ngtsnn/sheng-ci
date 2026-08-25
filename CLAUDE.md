@AGENTS.md

## Claude Code specifics

Everything above applies. These notes are Claude-only.

- Role agents live in `.claude/agents/*.md` and are **generated** from `team/roles/*.md`. Edit the charter, then run `python3 team/tools/sync-agents.py`.
- `.claude/skills` is a symlink to `team/skills`, shared with Codex. A skill added there is available to both tools.
- The agent registry refreshes at **turn boundaries**, so a newly added or renamed role becomes callable on the next message, not immediately.
- The same seven roles and three workflows are also packaged as the `sheng-ci-team` plugin, if you would rather install them than rely on this repo being the working directory. Rebuild it from `team/` with the layout in `team/README.md`.
