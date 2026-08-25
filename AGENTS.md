# Sheng Ci

**Sheng Ci** (生词, "new words") is a Chinese-language learning app for non-native speakers. Early stage — the stack and requirements are not yet defined, so treat nothing in `docs/` as settled unless it says so.

This file is the shared source of truth for both **Codex** (reads `AGENTS.md` natively) and **Claude Code** (reads it through a one-line import in `CLAUDE.md`). Edit this file, not the wrapper.

## Repository layout

```
AGENTS.md              this file — shared project instructions
CLAUDE.md              one-line import of this file, plus Claude-only notes
docs/                  team artifacts, one directory per role (tool-agnostic)
team/
  roles/               CANONICAL role charters — edit these
  skills/              CANONICAL workflows, shared by both tools via symlink
  tools/sync-agents.py generates the per-tool agent definitions
.claude/
  agents/*.md          GENERATED for Claude Code — do not edit
  skills -> ../team/skills
.codex/
  agents/*.toml        GENERATED for Codex — do not edit
.agents/
  skills -> ../team/skills
```

## The team

Seven specialist roles. Each has a charter, a defined scope, and a handoff to the next role.

| Role | Owns |
|---|---|
| `sc-ba` | Requirements, user stories, acceptance criteria, edge cases |
| `sc-po` | Research, PRD, prioritised backlog, scope, success metrics |
| `sc-pedagogy` | HSK sequencing, tones, hanzi acquisition, spaced repetition, learning outcomes |
| `sc-design` | Flows, screen specs, design tokens, accessibility, CJK typography |
| `sc-tech-lead` | Stack, data model, API contracts, offline/sync, ADRs, effort checks |
| `sc-dev` | Implementation, tests, debugging |
| `sc-qa` | Test plans, verification, edge-case hunting, ship calls |

Three workflows live in `team/skills/`: `sc-feature` (a feature through the whole team in four waves), `sc-review` (parallel critique of one artifact), `sc-publish` (push artifacts to the source of truth).

### Invoking a role

- **Codex** — agents are defined in `.codex/agents/*.toml`. Delegate in natural language: *"spawn sc-ba and sc-pedagogy in parallel to frame the review session."* Skills are invoked with `/skills` or a `$` mention.
- **Claude Code** — agents are in `.claude/agents/*.md`, invoked via the Task/Agent tool or by name: *"ask sc-pedagogy whether tone pairs come before individual tones."* Skills are invoked by name or slash command.

Either way: **pass absolute paths.** Subagents in both tools start with their own context and do not inherit the caller's working-directory assumptions.

## Working conventions

**Artifacts.** Roles hand off through `docs/`, one subdirectory per role — that shared tree is what makes the handoffs work. See `docs/README.md` for the map. Read what earlier roles wrote before adding to it; extend rather than duplicate.

**Stay in your lane.** The charters define scope deliberately. A BA that prioritises, or a designer that invents product scope, produces work the rest of the team cannot trust. Raise the question instead.

**Disagreement is the point.** Roles will contradict each other. Do not average them — surface the conflict with each side's reasoning and let a human decide.

**Separate stated from inferred.** Mark what came from the requester versus what you assumed. Quantify wherever a number is possible.

## Chinese-language rules — for every role

Most of the ways this product can fail are Chinese-specific, so these are not the engineer's problem alone:

- **Text handling.** Iterate by grapheme or code point, never by UTF-16 unit — rarer hanzi live outside the Basic Multilingual Plane and naive indexing splits them. Normalise to NFC once, at the boundary.
- **Identity.** Simplified↔traditional is many-to-many, not a lookup. Key vocabulary on `(simplified, traditional, pinyin, sense)` — never on the hanzi string, or 行 xíng/háng and 长 cháng/zhǎng silently conflate.
- **Pinyin.** Store toned, numbered, and tone-stripped forms. Search the stripped form. Verify ǖ ǘ ǚ ǜ render at every size — they break most naive type setups.
- **Typography.** Hanzi carry far more stroke detail than Latin glyphs and need a separate, larger minimum size with generous line-height. Specify CJK faces explicitly with fallbacks; never let a Latin-first font render hanzi.
- **Time.** Spaced-repetition arithmetic must survive day boundaries, DST, and timezone travel. "Due tomorrow" is a real calculation that real users break by flying west.
- **Test content** must include a supplementary-plane character, a traditional variant, a ǚ-class pinyin syllable, and a multi-character word with tone sandhi.

## Changing a role or workflow

Charters are canonical in `team/roles/*.md`; the per-tool files are generated.

```bash
# 1. edit team/roles/<name>.md
# 2. regenerate both tools' definitions
python3 team/tools/sync-agents.py
# 3. commit the generated files too, so neither teammate has to run the script
```

`python3 team/tools/sync-agents.py --check` exits non-zero if the generated files have drifted — suitable for a pre-commit hook or CI.

Workflows in `team/skills/` need no generation: both tools read `SKILL.md` with `name` and `description` frontmatter, and reach the same real directory through a symlink.

## Known issue — ClickUp

ClickUp is the intended source of truth and is **not currently reachable**. The setup is correct (`npx -y mcp-remote https://mcp.clickup.com/mcp`, per ClickUp's own docs) and OAuth and tool discovery both succeed, but ClickUp's MCP server publishes its tool *output* schemas in JSON Schema draft-07 while some clients validate 2020-12 only — so calls fail before reaching ClickUp. Not fixable in config. `sc-publish` detects this and falls back to the repo rather than losing work.
