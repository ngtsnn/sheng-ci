# Sheng Ci — team artifacts

Working directory for the cross-functional agent team (`team/`, role definitions in `.claude/agents/`).

| Path | Owner | Contents |
|---|---|---|
| `discovery/` | `sc-ba` | Requirements, user stories, acceptance criteria, edge cases |
| `product/` | `sc-po` | PRD, prioritised backlog, scope and non-goals, success metrics |
| `pedagogy/` | `sc-pedagogy` | Learning-science positions: sequencing, tones, spaced repetition |
| `design/` | `sc-design` | Flows, screen specs, design tokens, CJK typography, accessibility |
| `arch/` | `sc-tech-lead` | Architecture overview and ADRs under `arch/adr/` |
| `qa/` | `sc-qa` | Test plans and verification |

Empty — stack and requirements not yet defined.

Roles hand off through this tree: each reads what the previous roles wrote. When invoking a role, pass **absolute paths** — subagents do not inherit working-directory assumptions.

Start a feature with the `sc-feature` workflow, or invoke a single role directly.
