# Sheng Ci — team artifacts

Working directory for the cross-functional agent team (`team/`, canonical role charters in `team/roles/`). **ClickUp** (`workspace 90182998596`) is the source of truth; see `docs/.publish-map.json` for local-to-ClickUp mappings.

| Path | Owner | Contents |
|---|---|---|
| `discovery/` | `sc-ba` | Requirements, user stories, acceptance criteria, edge cases |
| `product/` | `sc-po` | PRD, prioritised backlog, scope and non-goals, success metrics |
| `pedagogy/` | `sc-pedagogy` | Learning-science positions: sequencing, tones, spaced repetition |
| `design/` | `sc-design` | Flows, screen specs, design tokens, CJK typography, accessibility *(Penpot retired to reference-only)* |
| `arch/` | `sc-tech-lead` | Architecture specs, licence register, and ADRs under `arch/adr/` |
| `qa/` | `sc-qa` | Test plans and verification |
| `plans/` | coordinator | Active execution checklist (`plans/task.md`) |

## Current Canonical Artifacts

| File | Status | ClickUp |
|---|---|---|
| [arch/adr/003-pwa-pivot.md](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/arch/adr/003-pwa-pivot.md) | **Accepted (2026-12-23)** | [ADR-003](https://app.clickup.com/90182998596/docs/2kzn6pj4-158/2kzn6pj4-238) |
| [arch/epic-1-dictionary-spec.md](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/arch/epic-1-dictionary-spec.md) | **Accepted / Implementing (2026-12-23)** | [Epic 1 Spec](https://app.clickup.com/90182998596/docs/2kzn6pj4-158/2kzn6pj4-258) |
| [arch/corpus-licences.md](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/arch/corpus-licences.md) | Active P5 licence register (2026-12-23) | Pending dedicated ClickUp page |
| [plans/task.md](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/plans/task.md) | Active execution tracker | — |
| `.publish-map.json` | Local ↔ ClickUp doc/page map | Workspace `90182998596` |

Roles hand off through this tree: each reads what the previous roles wrote. When invoking a role, pass **absolute paths** — subagents do not inherit working-directory assumptions.

Start a feature with the `sc-feature` workflow, or invoke a single role directly.
