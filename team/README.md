# Sheng Ci Team

A cross-functional product team for **Sheng Ci** (生词), a Chinese-language learning app.

Seven specialist roles, each with its own brief, its own scoped tools, and a defined handoff to the next role — plus three workflows that route work between them.

## The roles

| Agent | Role | Owns |
|---|---|---|
| `sc-ba` | Business Analyst | Requirements, user stories, acceptance criteria, edge cases |
| `sc-po` | Product Owner | Research, PRD, prioritised backlog, scope, success metrics |
| `sc-pedagogy` | Chinese Pedagogy | HSK sequencing, tones, hanzi acquisition, spaced repetition, learning outcomes |
| `sc-design` | Product Designer | Flows, screen specs, design system, accessibility, CJK typography |
| `sc-tech-lead` | Tech Lead / Architect | Stack, data model, API contracts, offline/sync, ADRs, effort checks |
| `sc-dev` | Engineer | Implementation, tests, debugging |
| `sc-qa` | QA | Test plans, verification, edge-case hunting, ship calls |

Every role carries Chinese-specific duties, because most of the ways this product can fail are Chinese-specific: hanzi outside the Basic Multilingual Plane, many-to-many simplified/traditional mapping, tone-mark rendering, pinyin search, and spaced-repetition arithmetic across timezones.

## The workflows

- **`sc-feature`** — one feature through the whole team in four waves, with real handoffs and surfaced disagreements
- **`sc-review`** — several roles critique one existing artifact in parallel
- **`sc-publish`** — push finished artifacts to ClickUp, with a local fallback

## Using it

Invoke a role directly:

> Ask sc-pedagogy whether we should teach tone pairs before individual tones.

Or run the pipeline:

> Run the daily review session through the team.

Roles can also be called in parallel when their work is independent — the `sc-feature` skill describes which waves parallelise safely.

## Artifact layout

Roles read and write a shared `docs/` tree in the repo. That shared tree is what makes the handoffs work.

```
docs/
├── discovery/   sc-ba
├── product/     sc-po
├── pedagogy/    sc-pedagogy
├── design/      sc-design
├── arch/        sc-tech-lead  (+ arch/adr/)
└── qa/          sc-qa
```

When invoking a role, pass **absolute paths** — subagents do not inherit your working-directory assumptions.

## Note on ClickUp

The documented setup (`npx -y mcp-remote https://mcp.clickup.com/mcp`) is correct. Some Claude clients currently reject the ClickUp server's draft-07 tool output schemas, which makes every ClickUp call fail before it reaches ClickUp. `sc-publish` detects this and falls back rather than losing work.
