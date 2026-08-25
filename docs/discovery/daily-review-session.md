# Discovery: The Daily Review Session

**Feature slug:** `daily-review-session`
**Author:** sc-ba
**Status:** Draft for review — first requirements artifact for Sheng Ci
**Date:** 2026-08-25

---

## 0. How to read this document

Sheng Ci has no prior artifacts under `docs/`, so almost every concrete number and rule
below is an **inference**, not a stated requirement. Markers:

- **[STATED]** — given by the requester.
- **[INFERRED]** — proposed by me as a defensible default so the spec is testable. Every
  inference is either resolvable from the Open Questions list or safe to change late.

Nothing here specifies UI, priority, or effort.

---

## 1. Problem and goal

Sheng Ci exists so a non-native learner retains Chinese vocabulary. Retention comes from
repeated, correctly-spaced retrieval. The **daily review session** is the loop where that
retrieval happens: the learner opens the app, is shown the cards their schedule says are
due, answers each one, and the app reschedules each card based on how they did.

Everything else in the product — adding words, browsing lists, statistics — is
instrumentation around this loop. If this loop is slow, lossy, or ambiguous about whether
the learner is "done", the product fails regardless of what else it does. **[INFERRED]**

**Goal:** a learner can complete their due reviews in one uninterrupted pass, on any
device, online or offline, and trust that no answer was lost and no card was shown twice
or skipped.

**Success signals** (measurement design belongs to `@sc-po`, but the loop must emit the
data): session completion rate, cards reviewed per session, review-day streak retention,
and count of reviews lost to sync failure — target zero. **[INFERRED]**

---

## 2. Scope

### In scope
Entering a session · queue construction · card presentation · learner response ·
grading · rescheduling · session completion · session abandonment and resumption ·
offline behaviour · day-boundary and timezone handling.

### Out of scope (adjacent, needs its own discovery)
- **Card authoring** — creating, editing, deleting a card; deck/list management. This
  spec assumes cards exist and are well-formed. **[STATED]**
- **Vocabulary discovery** — how a learner finds new words to add (import, HSK lists,
  text mining, recommendations). **[STATED]**
- **New-card introduction.** Distinct from both of the above and *not* settled: whether a
  session that has due reviews also introduces never-seen cards. See OQ-2. The queue model
  in §5 is built to accommodate it either way.
- Statistics/progress screens, notifications and reminders, social features, audio
  recording and pronunciation scoring.

### Deliberately not decided here
The **scheduling algorithm itself** (interval maths, ease factors, lapse handling) is a
pedagogy decision, not a requirements decision. This spec treats the scheduler as a pure
function and pins down only its contract (§6). See OQ-1.

---

## 3. Personas

| Persona | Description | What breaks the loop for them |
|---|---|---|
| **Mei — the daily habitual** | Reviews 15–40 cards every morning on the train. 6+ month history. | Patchy tunnel network; a session that can't be finished offline. |
| **Tom — the returner** | Used the app for three weeks, lapsed for two months, comes back to 1,400 due cards. | Being confronted with an unfinishable pile and quitting again. |
| **Priya — the night owl / traveller** | Reviews at 01:30 local, flies Singapore↔London monthly. | A "day" that ends at midnight, breaking her streak and double-counting reviews. |

Personas are **[INFERRED]** but each one exists to carry a specific edge case from §8.

---

## 4. Domain vocabulary

Precise terms, used consistently below. **[INFERRED]** unless noted.

| Term | Definition |
|---|---|
| **Card** | The smallest reviewable unit. Has a stable `card_id`, prompt content, and scheduling state. |
| **Scheduling state** | `due_at` (UTC instant), plus whatever the scheduler needs (interval, ease, lapse count, learning step). Opaque to this spec. |
| **Due** | `due_at <= now` at the moment the queue is built. |
| **Grade** | The learner's self-reported or system-derived recall outcome for one card presentation. |
| **Review event** | An immutable, append-only record: `{review_id (client-generated UUID), card_id, graded_at (UTC), grade, elapsed_ms, day_key, client_id, scheduler_version}`. The unit of sync. |
| **Session** | One contiguous working-through of a queue, with an id, a start time, and a terminal outcome. |
| **Review day / `day_key`** | The learner's logical day. A date string, **not** a calendar date: the local date at `graded_at` minus the day-start offset. See §9. |
| **Day-start hour** | Learner-configurable hour at which a new review day begins. Default **04:00 local**. |

---

## 5. Session lifecycle

```mermaid
stateDiagram-v2
    [*] --> Entering: learner opens review
    Entering --> Empty: 0 cards due
    Entering --> Active: >=1 card due
    Entering --> Blocked: no local data & no network

    Empty --> [*]: learner leaves
    Empty --> Active: learner opts into early review
    Blocked --> Entering: retry / network returns

    state Active {
        [*] --> Presenting
        Presenting --> Responding: learner reveals answer
        Responding --> Committing: learner grades
        Committing --> Presenting: queue not empty
        Committing --> Drained: queue empty
    }

    Active --> Suspended: app backgrounded / closed / crash
    Suspended --> Active: resume within resume window
    Suspended --> Abandoned: resume window elapsed
    Abandoned --> [*]
    Drained --> Complete
    Complete --> [*]
    Complete --> Active: learner opts into extra review
```

**Queue construction.** At session start the client builds an ordered queue from local
state only. The queue is a *snapshot*: cards that become due mid-session are not injected
into the running queue (they appear next session). Cards graded "again"/failed are
re-inserted per the scheduler's learning steps and *may* reappear within the same session.
**[INFERRED]**

---

## 6. The scheduler contract

The scheduler is a pure, deterministic, offline-capable function:

```
schedule(scheduling_state, grade, graded_at, scheduler_version) -> new_scheduling_state
```

Requirements on it, regardless of which algorithm `@sc-pedagogy` picks:

1. **Pure and offline.** No network, no wall-clock reads beyond the passed `graded_at`.
2. **Deterministic.** Same inputs, same output, on any client, in any timezone.
3. **Versioned.** `scheduler_version` is stamped on every review event so a replay after
   an algorithm change is auditable and reproducible.
4. **Replayable.** Applying the full ordered review log for a card from its initial state
   reproduces its current scheduling state exactly. This is what makes conflict resolution
   in §8.4 correct rather than merely plausible.
5. **Total.** Defined for every grade value including on a brand-new card and on a card
   whose `due_at` is months overdue.

Everything else about it — interval curve, ease, fuzz, leech handling, and **the grade
scale itself** — is out of scope here. See OQ-1.

---

## 7. User stories

Grade values below are written as `again | hard | good | easy` **[INFERRED]** purely so the
criteria are executable; `@sc-pedagogy` owns the real scale (OQ-1). Substituting a
different scale should not change any AC except where a specific value is named.

---

### US-1 — Start a review session

> As a learner, I want to open the app and immediately begin reviewing what's due, so that
> starting costs me no decisions.

**Acceptance criteria**

1. **Given** the learner has ≥1 due card locally, **when** they enter review, **then** the
   first card is presented without any intermediate confirmation step.
2. **Given** the queue is built, **when** the session starts, **then** the total card count
   for this session is fixed and displayed, and does not change as cards become due during
   the session.
3. **Given** the learner has ≥1 due card, **when** the session starts, **then** a session
   record is created locally with `session_id`, `started_at`, `day_key`, `client_id`, and
   `planned_card_count` — created locally and without requiring network.
4. **Given** cold start on a device with existing local data, **when** the learner enters
   review, **then** the first card is presented within **1000 ms** at p95 for a queue of up
   to 2,000 due cards. **[INFERRED — see NFR-1]**
5. **Given** two due cards with identical `due_at`, **when** the queue is built, **then**
   ordering is deterministic (tiebreak on `card_id`) so a rebuilt queue after a crash is
   identical.

---

### US-2 — Review a card and be graded

> As a learner, I want to attempt recall, see the answer, and record how I did, so that the
> app schedules the card according to my actual memory.

**Acceptance criteria**

1. **Given** a card is presented, **when** it first appears, **then** only the prompt side
   is shown; the answer is not present in the rendered view or recoverable from it.
2. **Given** the prompt is shown, **when** the learner reveals the answer, **then** the
   answer and the full grade set are shown together in a single state change.
3. **Given** the answer is revealed, **when** the learner selects a grade, **then** a review
   event is written to the local durable store **before** the next card is presented, and
   the write is atomic — a crash leaves either a complete event or none.
4. **Given** a review event is written, **when** the scheduler runs, **then** the card's new
   `due_at` is computed locally and persisted in the same atomic transaction as the event.
5. **Given** the learner has revealed an answer but not graded, **when** they attempt to
   advance, **then** advancing is not possible: a card can leave the queue only via a grade
   or via session abandonment.
6. **Given** any card presentation, **when** the learner grades it, **then** `elapsed_ms`
   (reveal → grade) is recorded on the event. **[INFERRED — needed for any future
   response-time-aware scheduling; cheap now, impossible to backfill later.]**
7. **Given** the learner grades a card `again`, **when** the scheduler returns a
   within-session learning step, **then** the card is re-inserted into the running queue and
   the session's remaining count reflects the re-insertion.

---

### US-3 — Finish a session

> As a learner, I want a clear, earned end to my session, so that I know I'm done and don't
> keep checking the app.

**Acceptance criteria**

1. **Given** the queue is drained, **when** the last card is graded, **then** a completion
   state is shown that unambiguously states the session is finished.
2. **Given** a completed session, **when** completion is reached, **then** the session
   record is closed with `ended_at`, `outcome = complete`, and `cards_reviewed`.
3. **Given** a completed session, **when** completion is reached, **then** review-day credit
   is awarded exactly once for that `day_key` (see §9, AC-9.4).
4. **Given** a completed session and cards that became due during it, **when** completion is
   reached, **then** the learner is told how many are now due and may start a new session;
   they are never silently rolled into the finished one.
5. **Given** a completed session, **when** the learner re-enters review with nothing due,
   **then** the empty state of US-4 is shown — not a second completion screen.

---

### US-4 — Nothing is due

> As a learner with no due cards, I want to understand that this is a good outcome and not a
> broken app, so that I don't invent work or churn.

**Acceptance criteria**

1. **Given** zero due cards and ≥1 card in the collection, **when** the learner enters
   review, **then** an empty state is shown stating that nothing is due and naming the next
   `due_at` in the learner's local time (e.g. "next review tomorrow at 09:00").
2. **Given** zero due cards, **when** the empty state is shown, **then** it offers an
   explicit **review ahead** action that pulls the *N* soonest-due cards into a session.
   **[INFERRED]** Reviewing ahead must be marked on the review event so `@sc-pedagogy` can
   decide whether early reviews are penalised in the interval calculation. See OQ-4.
3. **Given** zero cards in the collection at all (first run), **when** the learner enters
   review, **then** a distinct first-run state is shown that routes to the (out-of-scope)
   add-vocabulary flow. The two empty states must not be conflated.
4. **Given** zero due cards, **when** the empty state renders, **then** no session record is
   created.

---

### US-5 — Face a very large backlog without quitting

> As a returning learner with hundreds or thousands of due cards, I want a session that is
> finishable today, so that I come back tomorrow.

**Acceptance criteria**

1. **Given** the due count exceeds the **daily session cap** (default **100** new-in-session
   cards **[INFERRED]**), **when** the session starts, **then** the queue is truncated to
   the cap and the learner is shown both the session size and the true total backlog.
2. **Given** a truncated session, **when** the learner completes it, **then** the completion
   state offers continuing with another capped batch, and the offer is opt-in.
3. **Given** a truncated queue, **when** it is ordered, **then** ordering is by longest
   overdue first — subject to OQ-3, where `@sc-pedagogy` may prefer an interleaved or
   shortest-interval-first order. Whatever the rule, it is deterministic.
4. **Given** 10,000 due cards, **when** the learner enters review, **then** queue
   construction meets NFR-1 and memory use is bounded by the cap, not the backlog: the
   client must not materialise 10,000 cards' content to show 100.
5. **Given** any backlog size, **when** the session is presented, **then** the learner is
   never shown a raw unbounded count as the session's remaining-card figure.

---

### US-6 — Be interrupted and lose nothing

> As a learner interrupted mid-session, I want to return exactly where I left off, so that a
> phone call never costs me my progress.

**Acceptance criteria**

1. **Given** an active session, **when** the app is backgrounded, killed, or crashes,
   **then** every already-graded card retains its grade and new schedule; no graded review
   is replayed to the learner.
2. **Given** a card was revealed but not graded at the moment of interruption, **when** the
   learner resumes, **then** that card is presented again **from its prompt side**, ungraded.
   Partial state is discarded, never inferred as a grade.
3. **Given** an interrupted session, **when** the learner returns within the **resume window**
   (default **4 hours** and within the same `day_key` **[INFERRED]**), **then** the same
   session is resumed with its original queue snapshot minus graded cards.
4. **Given** an interrupted session, **when** the learner returns after the resume window,
   **then** the old session is closed with `outcome = abandoned` and a fresh queue is built
   from current due state. Graded cards from the abandoned session remain graded.
5. **Given** an interrupted session, **when** the learner resumes on a *different* device,
   **then** the second device does not resume the first device's session; it builds its own
   queue from synced state, and a card graded on device A is not re-presented on device B
   once sync has landed.
6. **Given** the app is killed between the durable write of a review event and the UI
   advancing, **when** the learner resumes, **then** the card is not shown again — the
   durable write is the source of truth, not the UI position.

---

### US-7 — Review with no network

> As a learner offline, I want a complete, normal session, so that connectivity is never a
> precondition for studying.

**Acceptance criteria**

1. **Given** no network and existing local data, **when** the learner enters review, **then**
   the session runs end to end with no degraded functionality and no blocking error.
2. **Given** no network, **when** cards are graded, **then** review events queue locally in
   durable, append-only storage and survive app termination and device restart.
3. **Given** a queued backlog of review events, **when** network returns, **then** events
   sync in `graded_at` order, and sync is **idempotent** — replaying an event with a
   `review_id` the server has already accepted is a no-op, not a duplicate.
4. **Given** sync fails, **when** the learner starts another session, **then** the unsynced
   events are retained (no cap-driven eviction under **5,000** pending events **[INFERRED]**)
   and the learner is warned only after the backlog exceeds **7 days** or the cap — not on
   every transient failure.
5. **Given** the same card was reviewed on two devices while both were offline, **when** both
   sync, **then** conflict resolution is a deterministic replay of the merged, ordered review
   log through the versioned scheduler (§6, item 4) — not last-writer-wins on scheduling
   state. Both review events are preserved in the log.
6. **Given** a first-run device with no local data and no network, **when** the learner enters
   review, **then** an explicit blocked state is shown that names the cause as connectivity
   and offers retry. This is the **only** state in this spec where the network is required.

---

## 8. Edge cases and required behaviours

Cases the ACs above already cover are cross-referenced; the rest are stated here as
requirements in their own right.

### 8.1 Volume
| Case | Required behaviour |
|---|---|
| 0 due, 0 cards | First-run state (AC 4.3) |
| 0 due, N cards | Empty state + next due time (AC 4.1) |
| 1 due | Normal session; no special-casing of a one-card session |
| >cap due | Capped batch + true backlog shown (AC 5.1) |
| 10,000+ due | Bounded memory and NFR-1 latency (AC 5.4) |
| Queue drained entirely by `again` re-insertions | Session cannot loop forever: after **10** presentations of one card in a session, the card is force-deferred out of the session. **[INFERRED — needs `@sc-pedagogy` sanity check]** |

### 8.2 Interruption
Covered by US-6. Two additional requirements:
- **Device clock moves backwards** mid-session (NTP correction, manual change): review events
  must remain monotonically ordered. Record both `graded_at` (wall clock) and a monotonic
  session sequence number; order by sequence within a session, by `graded_at` across sessions.
  **[INFERRED]**
- **Storage write fails** (disk full, quota exceeded): the grade is rejected and surfaced
  to the learner rather than silently dropped. A review the learner believes was recorded
  and wasn't is the worst failure this feature can have.

### 8.3 Connectivity
Covered by US-7. Additional: **captive portals and lying networks** — the client reports
online but requests hang. Treat sync as failed after a **10 s** timeout and fall back to
offline behaviour; never block the review loop on a pending sync. **[INFERRED]**

### 8.4 Multi-device
- A card graded on device A and synced must not be presented on device B (AC 6.5).
- A card graded on both devices offline merges by replay (AC 7.5).
- Sessions are **device-local**: a session is never resumed across devices (AC 6.5). Only
  review events are shared state.

### 8.5 Time — see §9.

---

## 9. Day boundaries and timezones

This is the area most likely to produce production bugs, so the rules are stated
explicitly. All **[INFERRED]**; OQ-5 asks `@sc-po` and `@sc-pedagogy` to confirm.

**R1 — Storage is absolute.** `due_at` and `graded_at` are stored as UTC instants. No local
date is ever persisted as a scheduling primitive.

**R2 — Due-ness is instant-based, not date-based.** A card is due when `due_at <= now`.
Timezone plays no part in whether a card is due. This alone removes most travel bugs.

**R3 — The review day is offset-based.** `day_key` = local calendar date of
`(graded_at converted to the device's current timezone) − day_start_hour`. With the default
04:00 day start, a review at 01:30 Tuesday belongs to **Monday's** review day. This is what
makes Priya's 2am session count as "yesterday's" study rather than breaking a streak she
already earned.

**R4 — Timezone is read at session start and frozen for the session.** A flight that lands
mid-session does not split one session across two review days.

**R5 — Streak credit is monotonic.** A review day is credited at most once, and a `day_key`
less than or equal to the most recently credited `day_key` never creates new credit. Flying
west and re-living a day grants no second credit; flying east and skipping a calendar date
does not break a streak, because credit keys off consecutive *credited* days, not calendar
arithmetic across the traveller's changing offsets.

**R6 — Scheduling never uses `day_key`.** `day_key` exists only for streaks, daily caps, and
analytics. Intervals are computed from instants (R1/R2). Mixing the two is the classic
source of "my cards came back a day early" reports.

**Acceptance criteria**

1. **Given** day start 04:00 and a review at 01:30 local on Tue 3 Mar, **when** `day_key` is
   computed, **then** it is `2026-03-02`.
2. **Given** a learner in UTC+8 who reviews at 23:00 and then flies to UTC+0 and reviews at
   19:00 the same UTC day, **when** both events are recorded, **then** the second review does
   not resurrect any card scheduled by the first, and no card's `due_at` shifts because the
   timezone changed.
3. **Given** a learner crosses the date line westward and re-experiences a calendar date,
   **when** they complete a session on the repeated date, **then** streak credit is not
   awarded twice (R5).
4. **Given** a learner completes two sessions within the same `day_key`, **when** the second
   completes, **then** review-day credit is awarded once, not twice.
5. **Given** a session in progress crosses the day-start hour, **when** it completes, **then**
   all its review events carry the `day_key` frozen at session start (R4), and the newly begun
   review day starts empty.
6. **Given** any device timezone or DST transition, **when** intervals are computed, **then**
   the resulting `due_at` differs by zero milliseconds from the same computation on a
   UTC device (R6).

---

## 10. Non-functional requirements

**[INFERRED]** — numbers are proposals for `@sc-tech-lead` to accept or reset.

| ID | Requirement |
|---|---|
| **NFR-1** | Queue construction and first-card render: **p95 < 1000 ms** cold start, **< 300 ms** warm, for collections up to **20,000** cards with up to **2,000** due. |
| **NFR-2** | Grade → next card presented: **p95 < 150 ms**, including the durable write. The loop must feel like flipping paper. |
| **NFR-3** | Durability: an acknowledged grade survives immediate process kill, 100% of the time. Verified by a kill-test in QA, not by inspection. |
| **NFR-4** | Offline: full session capability with zero network calls. Sync is strictly background. |
| **NFR-5** | Accessibility: full session completable by screen reader and by keyboard/switch control alone; grade controls meet a **44×44 pt** minimum target; Chinese text respects the OS dynamic-type setting up to **200%** without truncating the prompt. `@sc-design` owns the realisation. |
| **NFR-6** | Correct rendering of Simplified and Traditional characters, tone-marked pinyin (`lǜ`, `ǘ`), and rare/extension-B CJK glyphs, with a declared font fallback chain. |
| **NFR-7** | Interface i18n: the app chrome is localisable; card *content* is learner data and is never machine-translated or altered. |
| **NFR-8** | Battery/data: a 100-card offline session performs no network I/O; sync of 100 review events transfers **< 100 KB**. |
| **NFR-9** | Every review event is retained permanently (subject to the learner's data-deletion rights) — the log is the only thing that makes scheduler-version migration and conflict replay possible. |

---

## 11. Open questions

| ID | Question | Owner |
|---|---|---|
| **OQ-1** | What is the grade scale — binary (pass/fail), 4-point Anki-style, or a confidence slider? And which scheduling algorithm (SM-2, FSRS, custom)? Every interval AC depends on this; the loop's shape does not. | `@sc-pedagogy` |
| **OQ-2** | Does a session mix new-card introductions with due reviews, or are they separate sessions? If mixed: what's the daily new-card cap and the interleaving rule? | `@sc-pedagogy`, `@sc-po` |
| **OQ-3** | Backlog ordering: longest-overdue-first, shortest-interval-first, or interleaved? Longest-overdue-first is assumed in AC 5.3 and is the least defensible of my inferences. | `@sc-pedagogy` |
| **OQ-4** | Should reviewing ahead (AC 4.2) be allowed at all, and if so does an early review shorten the next interval? | `@sc-pedagogy` |
| **OQ-5** | Confirm the day-boundary model in §9: 04:00 default day start, learner-configurable, timezone frozen at session start. | `@sc-po`, `@sc-pedagogy` |
| **OQ-6** | Daily session cap: is 100 right, is it learner-configurable, and is it a cap on cards or on minutes? A time-boxed session is a plausible alternative framing for Tom. | `@sc-po` |
| **OQ-7** | Card types in v1 — is a card one-directional (hanzi→meaning) or does one word generate several cards (recognition, production, audio)? This changes what "due" and "the card count" mean, and it is the largest unresolved dependency in this spec. | `@sc-po`, `@sc-pedagogy` |
| **OQ-8** | Is there a server-side scheduler at all in v1, or is the client authoritative with the server as a sync log? §6 and §8.4 assume the latter. | `@sc-tech-lead` |
| **OQ-9** | Resume window of 4 hours (AC 6.3) — arbitrary. Is there a better rule, e.g. resume until the next day boundary? | `@sc-po` |
| **OQ-10** | Anonymous/local-only use: can a learner review before creating an account? Determines whether AC 7.6's blocked state can ever occur. | `@sc-po` |
| **OQ-11** | Undo — can a learner correct a mis-tap on a grade? Not specified above because it interacts with the append-only log (compensating event vs. deletion). Cheap now, expensive later. | `@sc-po`, `@sc-tech-lead` |
| **OQ-12** | Does the session need per-card audio playback, and must audio work offline? Affects NFR-4 and NFR-8 materially. | `@sc-po`, `@sc-design` |

---

## 12. Dependencies on adjacent work

- **Card authoring** must guarantee the card invariants this spec assumes: stable `card_id`,
  a non-empty prompt and answer, and initial scheduling state on creation.
- **Vocabulary discovery** determines backlog growth rate, which determines whether the
  US-5 cap is a rare path or the common one.
- **Sync/storage architecture** (`@sc-tech-lead`) must provide durable local append-only
  storage and idempotent event upload, per US-7.
