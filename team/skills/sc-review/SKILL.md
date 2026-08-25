---
name: sc-review
description: Get a cross-functional critique of an existing Sheng Ci artifact, decision or piece of work — a spec, a design, a schema, a screen, or shipped code. Use when the user asks "what does the team think of this", "review this", "poke holes in this", or wants several expert perspectives on one thing at once.
---

# Sheng Ci — cross-functional review

Put one artifact in front of several roles at once and collect the disagreements. Faster and more useful than a pipeline when the work already exists and the question is "is this right?"

## How to run it

1. **Read the artifact yourself first.** You need enough context to tell a real objection from a misunderstanding.
2. **Pick the relevant reviewers** — not all of them. Three sharp reviewers beat seven generic ones.

   | Artifact under review | Send it to |
   |---|---|
   | PRD, backlog, scope decision | `sc-ba`, `sc-pedagogy`, `sc-tech-lead` |
   | Design, screen spec, flow | `sc-pedagogy`, `sc-qa`, `sc-tech-lead` |
   | Architecture, schema, ADR | `sc-dev`, `sc-qa`, `sc-po` |
   | Implemented code | `sc-tech-lead`, `sc-qa` |
   | Anything touching how material is taught | always include `sc-pedagogy` |

3. **Run them in parallel**, each with the artifact path and the same question. Ask each explicitly for: what is wrong, what is missing, and what they would change — in that order.
4. **Deduplicate.** Several roles raising the same point is signal — report it once, and say that N roles independently raised it.

## Reporting

Rank findings by cost of being wrong, not by how many roles mentioned them. For each: what is wrong, why it matters, what to do about it, and which role raised it.

Separate confirmed problems from opinions. A reviewer saying "this will break for traditional characters" is a defect; "I would structure this differently" is taste. Label them differently.

End with a clear call: ship it, fix these first, or rethink it.
