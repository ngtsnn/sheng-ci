# Sheng Ci

**Sheng Ci** (生词, "new words") is a Chinese-language learning app for non-native speakers. Early stage — the stack and requirements are not yet defined, so treat nothing in `docs/` as settled unless it says so.

This file is the shared instruction set for both **Codex** (reads `AGENTS.md` natively) and **Claude Code** (reads it through a one-line import in `CLAUDE.md`). Edit this file, not the wrapper. It governs *how the team works*; what is actually true about the product lives in ClickUp — see below.

## Source of truth — ClickUp

**ClickUp is the source of truth for this project.** Workspace `90182998596`. Requirements, the PRD,
the backlog, the principles and every decision that has actually been made live there. The repo is
where work is drafted and code is written — it is not where the truth is kept.

What that means in practice, for every role:

- **Read ClickUp before deciding anything.** A file under `docs/` is a working draft. Where it
  disagrees with ClickUp, ClickUp is right and the local file is stale — say so rather than quietly
  following the copy that happens to be in front of you.
- **Your own output is not a decision.** Producing a document is not the same as it being agreed. An
  artifact becomes real when it is published to ClickUp and a human accepts it. Until then it is
  "proposed", not "decided" — write it that way.
- **Publish finished artifacts back** with the `sc-publish` workflow, which maintains
  `docs/.publish-map.json` so a later run updates the existing doc instead of creating a second copy.
- **Cite what you used.** When a conclusion rests on something in ClickUp, give the doc or task URL so
  a human can check it.

Known reference point: the cost principles below are the working copy of ClickUp doc `2kzn6pj4-138`
(https://app.clickup.com/90182998596/docs/2kzn6pj4-138). **ADR-003 (PWA pivot) is ACCEPTED as of
2026-12-23** (ClickUp `2kzn6pj4-158` / `2kzn6pj4-238`, mirrored at `docs/arch/adr/003-pwa-pivot.md`).

## Operating principles — cost

> Canonical statement of these principles: ClickUp doc `2kzn6pj4-138`
> (https://app.clickup.com/90182998596/docs/2kzn6pj4-138). This section is the machine-readable
> copy the agents actually read. If the two ever disagree, the ClickUp doc wins and this section
> is stale — say so rather than following it.

These are project constraints, not preferences. They bind every role, in both tools. If a
piece of work can only be done by breaking one, the work is blocked — say so and escalate
rather than delivering something that quietly costs money.

### P1 — Free to build, free to run

Sheng Ci ships free to learners and runs on free tiers. Assume a **$0/month budget** and no
card on file. There is no paid infrastructure line, no paid API line, no paid seat. A design
whose cheapest correct form costs money is not a design yet.

- Free-tier managed services, or things self-hostable at zero cost. Nothing else.
- **No monetisation in scope.** No paywall, subscription tier, ads or "premium" split. Do not
  design one, do not leave a hook for one, and do not propose one as a way to fund the
  infrastructure. If revenue ever enters scope, a human will say so explicitly.
- **Push work to the client.** Compute on the learner's device is free and scales for nothing;
  compute on a server is metered. The backend exists for what genuinely cannot happen on
  device — account identity, sync, the shared corpus — and for nothing else.
- **Nothing on the keystroke path touches the network.** *(ADR-002, 2026-08-28; **time-boxed Epic 1
  exception accepted under ADR-003, 2026-12-23**.)* Long-term target: the dictionary search index
  — hanzi, pinyin toned/toneless/numbered, Hán-Việt, Vietnamese definitions — runs on-device
  (IndexedDB + R2 shards, returning in **Epic 1.5**). **For Epic 1 only**, search is server-only
  via Supabase Free Postgres RPC (`search_dictionary`) with a **1-char minimum for CJK hanzi**
  (`\p{Script=Han}`), **2-char minimum for Latin/pinyin/Vietnamese**, **300 ms debounce**, and
  `AbortController` cancellation. Local Sổ tay (notebook), search history, and app shell remain
  offline. Anonymous server-side search analytics retain only `query_norm`, `query_kind`,
  `result_count`, `created_at` (zero user id, session id, or IP).
- Local-first is both the pedagogy answer and the cost answer. The design that lets someone
  study on a subway is the same design that keeps request counts near zero.

### P2 — The free tier is a design input, not a footnote

Any proposal that touches infrastructure carries a **Cost & limits** table. No table, no decision:

| Service | Used for | Free-tier ceiling | Projected usage @ 1k MAU | Headroom | Behaviour at the ceiling | Exit cost |
|---|---|---|---|---|---|---|

- "Behaviour at the ceiling" must be a real answer: hard stop, throttle, silent data loss, or a
  surprise bill. **A free tier that fails into a bill is treated as a paid service** and escalated
  under P4.
- Check the limits that actually bite small projects, not just the headline one: cold starts,
  projects auto-paused after inactivity (several free Postgres tiers suspend after about a week
  idle), row and storage caps, monthly egress, per-day rather than per-month request quotas,
  and free-tier data retention.
- Count the whole team's usage, CI included. Build minutes and runner hours are a free tier too.

### P3 — Verify limits, never recall them

Free-tier terms change often, and stale quota numbers are the single most likely mistake an
agent will make here. **Never state a price, quota or free-tier boundary from memory.** Fetch the
vendor's own pricing page, quote the figure, link the URL, and date it — "Supabase free tier,
checked 2026-08-26". If you cannot verify it, write `UNVERIFIED` beside the number and say so in
your return. A confidently wrong quota is worse than an open question, because the team builds
on it.

### P4 — Escalating a paid dependency

Free-tier is a strong default, not a wall. If nothing free does the job, do not silently pick the
paid option, and do not quietly degrade the feature to avoid asking. Stop and escalate in this
shape:

1. What the feature needs, and why each free option fails — named, with the specific thing that breaks.
2. The cheapest paid option, with the real monthly figure at projected usage (verified per P3).
3. The degraded free alternative, and what the learner loses.
4. Your recommendation, one line.

Then **wait for a human decision.** Assume the answer is no until you hear otherwise, and carry on
with whatever is not blocked.

Things that look free and are not — escalate these rather than assuming: an Apple Developer
account ($99/yr) for iOS distribution, a custom domain, per-token LLM or TTS APIs, managed
databases past a trial, and anything wanting a card "just for verification".

### P5 — Licences are a cost

Free to run is not free to ship if the content is encumbered. Every corpus, dictionary, font,
audio set and image gets its licence recorded beside it **before** it is used, with the obligation
spelled out — CC-CEDICT is CC BY-SA (attribution *and* share-alike, which reaches into anything
derived from it), Noto fonts are SIL OFL, and much of the pinyin and audio data circulating online
has no clear licence at all. Unlicensed data is a blocker, not a shortcut. Whoever finds an asset
records its licence; `sc-po` makes the call on whether the obligation is acceptable.

### P6 — Keep the exit cheap

Free tiers get cancelled and limits get cut, usually with little notice. Bias toward things the
team could move off in a weekend: standard SQL over proprietary query languages, portable file
formats, vendor SDKs kept behind a thin interface of our own, data exportable at any time. Lock-in
is a cost that arrives later, at the worst possible moment.

## Repository layout

```
AGENTS.md              this file — shared project instructions
CLAUDE.md              one-line import of this file, plus Claude-only notes
README.md              how to install and run the monorepo
pnpm-workspace.yaml    pnpm workspaces: apps/* and packages/*
apps/
  web/                 Vite + React 19 + TypeScript SPA PWA (Cloudflare Pages, vite-plugin-pwa,
                       React Router v7, TanStack Query, @supabase/supabase-js, Tailwind CSS v4 +
                       shadcn/ui Radix primitives + Lucide icons; Penpot retired to reference-only)
  mobile/              Expo app (React Native + heroui-native) — PARKED as-is per ADR-003 (2026-12-23)
packages/              shared code with NO react-native or expo-* imports
  dictionary-core/     @sheng-ci/dictionary-core  normalization, identity, query guard, types, fixtures
  theme/               @sheng-ci/theme            design tokens (D7/D8), AppThemeProvider, useAppTheme
  i18n/                @sheng-ci/i18n             locales, createI18n, resolveLanguage
  api/                 @sheng-ci/api              createApiClient (axios), createQueryClient (not on Epic 1 Supabase search path)
  tsconfig/            @sheng-ci/tsconfig         shared tsconfig bases
supabase/              Postgres SQL migrations, RLS policies, RPCs (search_dictionary, health_ping)
scripts/corpus/        Corpus ETL (CC-CEDICT, CVDICT, Unihan, HSK 3.0, hanzi-writer-data, overrides)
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
| `sc-design` | Flows, screen specs, design tokens, accessibility, CJK typography *(Penpot retired as a design gate — reference-only; web UI uses Tailwind CSS v4 + shadcn/ui Radix + Lucide)* |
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

## ClickUp connectivity — RESOLVED 2026-08-28

**This section previously said ClickUp was unreachable and not fixable. That is no longer true, and
the old diagnosis was wrong.** Do not treat ClickUp as unavailable, and do not fall back to the
repo without trying it.

**What it actually was:** a **client-side validator regression in Claude**
([claude-code#86142](https://github.com/anthropics/claude-code/issues/86142)) that rejected any tool
declaring its `outputSchema` in JSON Schema draft-07, introduced between 2026-08-04 and 2026-08-12.
It reproduced on plain local stdio servers with no `mcp-remote` anywhere in the path, which rules
out the old "wrong route for the plan" theory entirely. Upstream cause: `zod-to-json-schema`, used
by every v1-era SDK server, stamps draft-07 on everything
([typescript-sdk#2532](https://github.com/modelcontextprotocol/typescript-sdk/issues/2532)).
The rejection happened **before dispatch**, so no blocked call ever reached ClickUp and there were
never any partial writes. `clickup_get_task` kept working throughout — because it declares no
`outputSchema`, which was the tell.

**The fix, installed and verified 2026-08-28:** `~/.local/bin/mcp-schema-shim.js`, a small stdio
proxy that strips `outputSchema` from `tools/list` responses. A tool with no output schema has
nothing to validate. The desktop config entry is:

```json
"clickup": {
  "command": "node",
  "args": ["/Users/<you>/.local/bin/mcp-schema-shim.js",
           "npx", "-y", "mcp-remote", "https://mcp.clickup.com/mcp"]
}
```

Note the **absolute path** — `~` is not expanded in `claude_desktop_config.json`, because args go
straight to the process with no shell. The same shim rescues any other server that breaks this way.

Doc reads, search, doc writes and task writes are all confirmed working. `sc-publish` should
publish to ClickUp normally; its repo fallback is for genuine outages only, and work staged that
way remains **pending publication, not decided.**
