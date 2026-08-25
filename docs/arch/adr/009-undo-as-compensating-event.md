# ADR 009 — Undo as a compensating event, with merge-time effectiveness (answers OQ-11)

**Status:** Accepted — resolves BA OQ-11 / PRD OQ-11, the half routed to `@sc-tech-lead`
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Irreversible in shape.** The PRD is right that retrofitting compensation semantics into a log with millions of rows is exactly the migration pedagogy §7 warns about. The *policy* (one level, in-session) is cheap to widen later; the *representation* is not.

---

## Context

PRD OQ-11 ships undo in v1: *"One level deep, previous grade only, within the session, as a compensating `review_undo` event referencing the original `review_id`. Never a delete, never a mutation."* The product reasoning is sound — two-button grading with auto-advance makes mis-taps frequent, and a mis-tapped "Again" injects a false lapse into the data asset.

The technical half was left to me, and it is the interesting half: **an undo has to be well-defined under replay, including when the merge order is not the order in which the events were created.** BA §6.4 makes replay the basis of conflict resolution, so an undo whose meaning depends on when you look at it would make conflict resolution non-deterministic.

## Options considered

| Option | Verdict |
|---|---|
| Delete the row | Rejected outright. Violates append-only; destroys the signal that a rating was retracted; makes two devices' logs diverge irreconcilably. |
| Mutate a `voided` flag on the original row | Rejected. Requires `UPDATE` on `review_log` (ADR-002 forbids it), and a flag flipped on one device does not propagate through an append-only sync. |
| **Compensating `UNDO` event, effectiveness evaluated at replay time** | **Chosen** |
| Compensating event plus a re-issued corrected `REVIEW` | Chosen *as the UX*, built on the above: undo then re-grade is two events. |

## Decision

### Representation

An `UNDO` is a `review_log` row with `kind = 2` and `target_event_id` set to the `event_id` of the `REVIEW` it retracts. It carries its own `event_id`, `client_id`, `device_seq`, `session_id`, `session_seq` and `reviewed_at_utc_ms` like any other event. Nothing is mutated; nothing is deleted.

### Effectiveness rule — the part that makes replay deterministic

An `UNDO` is **effective** if and only if, in the **canonical order of the merged log** (ADR-003), its target is:

1. a `kind = 1` `REVIEW` event,
2. for the same `card_id`,
3. **the last effective `REVIEW` for that card** at the point the `UNDO` appears in canonical order,
4. not already the target of an earlier effective `UNDO`.

Otherwise the `UNDO` is **ineffective**: it stays in the log, it is visible, it is flagged, and it has no effect on the fold.

```
effective_events(card):
  eff = []
  for e in events(card) ordered by canonical_order:
    if e.kind == REVIEW:            eff.append(e)
    elif e.kind == UNDO:
      if eff and eff[-1].kind == REVIEW and eff[-1].event_id == e.target_event_id:
          eff.pop()                  # effective
      else:
          mark_ineffective(e)        # recorded, not applied
    else:                            eff.append(e)   # CARD_CREATED, RESCHEDULE, RESET, …
  return eff

state(card) = fold(apply, NEW, effective_events(card))
```

This is a pure function of the merged log. Two devices with the same set of events compute the same result, in any arrival order. That is the whole requirement.

### Why "last effective review" and not "any review"

Allowing an undo to reach back past later reviews would mean the fold has to *re-derive* every downstream state, which is fine (it is a fold, that is what it does) — but it also means the learner's card can silently change its due date days after they undid something, on a device that was not present when either event happened. That is a correct system that behaves like a haunted one. Constraining undo to the tail makes the operation locally comprehensible and keeps the fold's output stable against out-of-order arrival.

### The cross-device case, worked

Device A grades card X `again` at t1. Device B, offline, grades card X `good` at t2 > t1. Device A undoes at t3 > t2 (but A has not seen B's event).

- On device A before merge: the undo is effective; A's local state reverts.
- After merge, canonical order is `REVIEW@t1, REVIEW@t2, UNDO@t3(→t1)`. At the `UNDO`, the last effective review is `t2`, not `t1`. **The undo is ineffective.** Both reviews stand; the card's state is the fold through both.
- The `UNDO` row is retained with `ineffective_reason = 'superseded'`, surfaced in telemetry, and — if it materially changed the card's due date — reported to the learner as a normal sync reconciliation, not an error.

Deterministic, lossless, and it does not require the two devices to have agreed on anything.

### v1 policy (the UX constraints, which are cheap to widen)

- **One level deep**, previous grade only, **within the current session, on the current device** (PRD OQ-11). Enforced in the UI, not in the fold — the fold accepts any valid undo, so widening the policy later is a UI change with no schema or replay implication.
- Undo is **not** offered once the next card has been graded.
- Undo does not remove the *presentation* from the record: `presentation_no` on the subsequent re-grade still increments, so the max-3-presentations bound (PRD §6) is not defeated by undoing.
- The undo itself takes the same atomic transaction as a grade (ADR-002): append the `UNDO`, recompute the card's state by replaying the card, rewrite the materialised row, adjust `session` counters. One fsync.

### Consequences for downstream consumers

- **FSRS optimiser training** must exclude reviews retracted by an effective `UNDO`. This is possible precisely because they are flagged rather than deleted — a deletion would have silently changed the training set with no record. The exclusion is a `WHERE` clause, and it can be revisited (an undone rating is itself evidence about the UI, if not about memory).
- **PRD §9.2 calibration RMSE** likewise excludes undone reviews, and excludes `stimulus_ok = 0` rows (ADR-008).
- **Undo rate is a product metric worth having**: an undo rate above ~2% of reviews says the two-button auto-advance UI is mis-firing, which is a design finding the PRD's §4.5 bet depends on. Free, since the events are already there.

## Consequences

**Good**
- Undo is representable, replayable, mergeable and auditable, with no mutation anywhere.
- The v1 policy can be relaxed (multi-level, cross-session, cross-device) later with zero data migration.
- The optimiser is protected from mis-tap noise without losing the record of it.

**Bad / accepted**
- An undo can be silently ineffective after a merge. This is the correct behaviour but it needs a one-line explanation in the UI when it changes a visible due date, and `@sc-design` should own that copy.
- Every consumer of the log must apply `effective_events()` rather than reading `review_log` directly. Enforced by making the raw table private to `packages/db` and exposing only the folded reader.
- ~2 person-weeks, not the backlog's 1 (bundled into P7). See `overview.md` §8.
