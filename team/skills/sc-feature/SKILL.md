---
name: sc-feature
description: Run a feature through the whole Sheng Ci product team — discovery, product decision, pedagogy check, design, architecture, build and QA — in the right order with real handoffs. Use when the user says "run this through the team", "spec out <feature>", "take <feature> from idea to plan", or names a Sheng Ci feature and wants more than one perspective on it.
---

# Sheng Ci — full feature pipeline

Route one feature through the cross-functional team. The value is in the handoffs: each role reads what the previous roles wrote, so the output is one coherent position rather than seven disconnected opinions.

## Before you start

1. **Locate the docs root.** Default to `docs/` inside the Sheng Ci repo. If the repo lives on the user's device, confirm the mounted path first. Create `docs/{discovery,product,pedagogy,design,arch/adr,qa}` if missing.
2. **Pass absolute paths.** Subagents do not share your working directory assumptions. Tell each one exactly where to read from and write to.
3. **Confirm scope with the user** if the feature is more than a sprint's worth of work. Ask what to include before spending seven agents on it.

## The waves

Run each wave in parallel, and wait for the wave to finish before starting the next — later roles genuinely need the earlier artifacts.

**Wave 1 — frame the problem** (parallel)

- `sc-ba` — requirements, user stories, acceptance criteria, edge cases
- `sc-pedagogy` — the learning-science position on this feature

Pedagogy runs early on purpose. Discovering in wave 4 that the interaction teaches nothing is expensive.

**Wave 2 — decide** (single)

- `sc-po` — reads wave 1, writes the PRD and prioritised backlog, sets non-goals and success metrics

**Wave 3 — shape it** (parallel)

- `sc-design` — flows and screen specs against the PRD
- `sc-tech-lead` — architecture, data model, ADRs, effort reality-check

**Wave 4 — build and check** (sequential)

- `sc-dev` — implements against design + architecture
- `sc-qa` — writes the test plan from the acceptance criteria, then verifies what was built

Stop after wave 3 unless the user asked for code. A spec that everyone agrees on is usually the deliverable.

## Handling disagreement

Roles will contradict each other — that is the point. When they do, do not average them. Surface the conflict to the user with each side's reasoning and a recommendation. Common ones:

- `sc-pedagogy` wants depth, `sc-po` wants scope cut → present the learning cost of the cut
- `sc-design` specifies something `sc-tech-lead` calls expensive → ask for the cheaper version that keeps the value
- `sc-qa` says do-not-ship, `sc-po` wants to ship → list the specific blockers and let the user decide

## Finishing

Summarise in plain language: what was decided, what each role produced, where the artifacts are, what conflicts remain open, and what needs a human decision. Do not paste the full artifacts into the chat — link them.

Then offer to publish to the team's source of truth with the `sc-publish` skill.
