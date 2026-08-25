# ADR 003 — The review log: one append-only event stream, replayable, self-describing

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Irreversible.** This is the decision both the PO (backlog G1 `GATE`) and pedagogy (§7.1) identify as the one that cannot be undone. Additive change is always possible; changing the *meaning* of a column, the identity scheme, or the ordering rule after there is history is not. Everything below is written to be additive-only forever.

---

## Context

Pedagogy §1 makes the argument precisely: FSRS is swappable, the algorithm is *not* the irreversible decision — **the log is**. FSRS's optimiser trains on review history, not on scheduler state, so with a rich enough log we can swap FSRS-6 → FSRS-7 → whatever wins in 2029 and refit every user retroactively. Without it, every user restarts.

Three separate documents constrain this table and they do not fully agree on field names:

- BA §4 `review_event`: `review_id`, `card_id`, `graded_at`, `grade`, `elapsed_ms`, `day_key`, `client_id`, `scheduler_version`; plus §8.2's monotonic session sequence number.
- Pedagogy §7.1: eighteen fields including `stability_before`, `difficulty_before`, `elapsed_days`, `scheduled_days`, `answer_text`, `error_type`, `params_version`.
- PRD: `reviewed_ahead` retained even though the feature is cut (OQ-4); undo as a compensating event (OQ-11); `was_typed`, `expected_tone`/`given_tone`/`syllable_index` (D2).

This ADR reconciles all three and adds four things none of them specify, each of which is unrecoverable if omitted.

## The four additions, and why each is not optional

**1. The parameters must be in the log, not just referenced by version.**
A review event that records `scheduler_version = 'fsrs-6'` but not *which 21 weights and which desired retention* were in effect is **not replayable**. Pedagogy §1 plans per-user parameter optimisation re-run monthly from ~2,000 reviews. The moment a user's weights change, every prior event was produced under different parameters, and a replay that assumes today's weights produces a different card state than the one the learner actually experienced. Fix: an append-only, content-addressed `fsrs_params` table, and `review_log.params_id` referencing it. `params_id = BLAKE3(canonical_json(weights || desired_retention || learning_steps || max_interval || fuzz_seed_policy))`. The params rows sync alongside the events.

**2. Three different notions of order, deliberately not conflated.**

| Concern | Field | Property |
|---|---|---|
| Identity | `event_id` (UUIDv7) | Globally unique with no coordination. Time-prefixed so B-tree inserts append at the right edge. **Never used as the semantic order.** |
| Sync cursor | `(client_id, device_seq)` | Dense, strictly monotonic per device, from a durable counter. Immune to clock movement. Gaps are detectable; resume is a single integer. |
| Semantic time | `reviewed_at_utc_ms`, `session_seq` | What the learner experienced. Wall-clock, therefore untrustworthy — see §"Clock clamping". |

Conflating any two of these is the classic distributed-log bug. UUIDv7 embeds wall-clock, so it inherits clock lies; `device_seq` does not, which is why the *sync protocol* uses `device_seq` and *replay* uses `reviewed_at_utc_ms`.

**3. Quantisation of FSRS state at the storage boundary.**
FSRS uses `exp` and `pow`. IEEE-754 arithmetic is deterministic, but *transcendental libm functions are not bit-identical across implementations* — Hermes on device and V8 in CI/server can differ in the last ULP. Over a 40-event replay those differences compound. Since "deterministic replay" is the basis of our conflict resolution (BA §6.4), this is a real correctness risk, not a theoretical one.

Rule: **`stability` and `difficulty` are quantised to 1e-4 before they are persisted and before they are fed into the next computation.** The canonical scheduler is defined as `q(f(q(prev), …))` where `q(x) = round(x * 1e4) / 1e4`. A ~1e-16 relative libm difference cannot cross a 5e-5 rounding boundary except with probability ~1e-12 per step. And because we *also* store `stability_after`/`difficulty_after`, any residual divergence is **detectable** by the fsck job rather than silent.

**4. Every event records the scheduler's outputs, not just its inputs.**
`stability_after`, `difficulty_after`, `due_at_after_ms` are redundant with a correct replay — that is exactly the point. They are the oracle that lets a replay assert equality instead of assuming it. Cost: 24 bytes per row. Value: the difference between "our conflict resolution is correct" and "our conflict resolution is plausible."

## Decision

### `fsrs_params` — append-only, content-addressed

```sql
CREATE TABLE fsrs_params (
  params_id         BLOB NOT NULL PRIMARY KEY,   -- BLAKE3-128 of the canonical JSON below
  scheduler_version TEXT NOT NULL,               -- 'fsrs-6'
  weights_json      TEXT NOT NULL,               -- canonical JSON array of the 21 FSRS-6 weights
  desired_retention REAL NOT NULL,               -- 0.85 | 0.90 | 0.92
  learning_steps    TEXT NOT NULL,               -- '["1m","10m"]'
  relearning_steps  TEXT NOT NULL,               -- '["10m"]'
  maximum_interval_d INTEGER NOT NULL,           -- 730
  fuzz_enabled      INTEGER NOT NULL,            -- 1
  origin            INTEGER NOT NULL,            -- 0 PUBLISHED_DEFAULT 1 POPULATION_FIT 2 USER_FIT
  created_at_utc_ms INTEGER NOT NULL
) WITHOUT ROWID;
```

Fuzz (`±5%` jitter, pedagogy §1) is a **deterministic function of `(card_id, reps)`**, never `Math.random()`. A random fuzz is not replayable, and an unreplayable fuzz silently breaks every equality assertion in this ADR. This is a small rule with a large blast radius.

### `review_log` — the table

```sql
CREATE TABLE review_log (
  local_seq         INTEGER PRIMARY KEY,          -- rowid; local insertion order; NEVER synced
  event_id          BLOB    NOT NULL UNIQUE,      -- UUIDv7, 16 bytes
  kind              INTEGER NOT NULL,             -- see kinds table
  schema_version    INTEGER NOT NULL,             -- of this row's encoding

  -- provenance and ordering ------------------------------------------------
  client_id         BLOB    NOT NULL,             -- UUIDv4, 16 bytes, one per install
  device_seq        INTEGER NOT NULL,             -- durable monotonic counter per client_id
  session_id        BLOB,                         -- UUIDv7; NULL for non-session events
  session_seq       INTEGER,                      -- monotonic within session, from a monotonic clock
  reviewed_at_utc_ms INTEGER NOT NULL,            -- clamped wall clock (see below)
  day_key           TEXT    NOT NULL,             -- 'YYYY-MM-DD', frozen at session start (BA R4)
  tz_offset_min     INTEGER NOT NULL,             -- offset in effect when day_key was computed
  day_start_hour    INTEGER NOT NULL,             -- learner setting in effect (default 4)

  -- subject ----------------------------------------------------------------
  card_id           BLOB    NOT NULL,
  lexeme_id         BLOB    NOT NULL,             -- denormalised: word-level analytics never join
  card_type         INTEGER NOT NULL,             -- 1 RECOGNIZE 2 LISTEN 3 PRODUCE 4 WRITE 5 CLOZE

  -- what the learner did ---------------------------------------------------
  rating            INTEGER,                      -- 1..4, FSRS scale, even when the UI shows 2 buttons
  ui_grade          INTEGER,                      -- what was actually pressed, pre-mapping
  latency_ms        INTEGER,                      -- reveal -> grade   (BA AC 2-6)
  presented_ms      INTEGER,                      -- present -> reveal (thinking time; free now, unbackfillable)
  was_typed         INTEGER NOT NULL DEFAULT 0,
  answer_text       TEXT,                         -- NFC-normalised raw input; NULL unless was_typed
  error_type        INTEGER,                      -- 0 NONE 1 TONE 2 SEGMENT 3 TYPO_D1 4 BLANK 5 OVERRIDE
  error_detail      TEXT,                         -- JSON: {syllable_index, expected_tone, given_tone}
  reviewed_ahead    INTEGER NOT NULL DEFAULT 0,   -- feature cut in v1; field retained (PRD OQ-4)
  session_position  INTEGER,                      -- 1-based index within the session
  presentation_no   INTEGER,                      -- nth presentation of THIS card in THIS session (cap 3)
  stimulus_ok       INTEGER NOT NULL DEFAULT 1,   -- 0 => the prompt did not fully render; see NFR-12

  -- scheduler inputs: everything replay needs, and nothing it has to guess --
  fsrs_state_before INTEGER,                      -- 0 NEW 1 LEARNING 2 REVIEW 3 RELEARNING
  learning_step_before INTEGER,
  reps_before       INTEGER,
  lapses_before     INTEGER,
  elapsed_days      REAL,                         -- max(0, reviewed_at - last_review_at)/86400e3
  scheduled_days    REAL,                         -- the interval this review was scheduled at
  stability_before  REAL,                         -- quantised 1e-4; NULL iff fsrs_state_before = NEW
  difficulty_before REAL,                         -- quantised 1e-4; NULL iff fsrs_state_before = NEW
  params_id         BLOB    NOT NULL REFERENCES fsrs_params(params_id),
  scheduler_version TEXT    NOT NULL,             -- denormalised from params for cheap filtering

  -- scheduler outputs: the replay oracle -----------------------------------
  stability_after   REAL,
  difficulty_after  REAL,
  due_at_after_ms   INTEGER,

  -- non-REVIEW kinds --------------------------------------------------------
  target_event_id   BLOB,                         -- UNDO -> the event it cancels
  payload           TEXT                          -- JSON, kind-specific; see below
);
```

#### Event kinds

| `kind` | Name | Effective on card state? | Payload |
|---|---|---|---|
| 1 | `REVIEW` | yes | — |
| 2 | `UNDO` | cancels `target_event_id` | `{reason}` — see ADR-009 |
| 3 | `RESCHEDULE` | yes — shifts `due_at`, preserves S/D | `{shift_days, scope}` (pedagogy §5 "reschedule my backlog") |
| 4 | `CARD_CREATED` | yes — establishes initial state | `{initial_state, source}` |
| 5 | `CARD_STATUS` | yes — LOCKED/ACTIVE/PARKED/RETIRED | `{from, to, cause}` (PRODUCE unlock, leech park) |
| 6 | `PARAMS_ADOPTED` | no — records a params switch | `{from_params_id, to_params_id}` |
| 7 | `RESET` | yes — tombstone, resets to NEW | `{scope}`. **Never a delete** (pedagogy §7.1) |
| 8 | `MANUAL_STATE_SET` | yes | `{state}` — support/debug escape hatch, must exist or someone will `UPDATE` |

`CARD_CREATED` matters more than it looks: replay needs an initial state that is itself in the log, or the fold has an un-synced starting point and two devices can disagree about a card they both think they created.

#### Indexes

```sql
CREATE UNIQUE INDEX ix_rl_cursor  ON review_log(client_id, device_seq);
CREATE INDEX ix_rl_card_order     ON review_log(card_id, reviewed_at_utc_ms, session_seq, event_id);
CREATE INDEX ix_rl_day            ON review_log(day_key) WHERE kind = 1;
CREATE INDEX ix_rl_session        ON review_log(session_id, session_seq);
CREATE INDEX ix_rl_undo_target    ON review_log(target_event_id) WHERE target_event_id IS NOT NULL;
```

Deliberately **not** indexed: `lexeme_id`. Sibling burial (pedagogy §2) is served in O(1) by the denormalised `lexeme_state.last_any_review_ms`, updated in the same grade transaction. An index here would cost ~26 B/row for a query we never run on the hot path; word-level analytics run as a full scan on a background thread once a day, which at 55k rows is ~30 ms.

| Query | Index used | Frequency | Budget |
|---|---|---|---|
| Sync: rows to upload | `ix_rl_cursor` range from watermark | ~6/day | 5 ms |
| Replay one card | `ix_rl_card_order` | on merge / fsck | 0.5 ms + 40 µs FSRS |
| Throttle: 7-day median completed | `ix_rl_day`, ~1,050 rows | 1/session | 3 ms |
| Session resume | `ix_rl_session` | on resume | 2 ms |
| Undo resolution | `ix_rl_undo_target` | on merge | 1 ms |

### Clock clamping (BA §8.2)

Device clocks move backwards — NTP corrections, manual changes, timezone-implementing-devices getting it wrong. Rule, applied at write time:

```
reviewed_at_utc_ms = max(wall_clock_now_ms, device_state.max_reviewed_at_ms + 1)
```

`device_state.max_reviewed_at_ms` is a durable high-water mark updated in the same transaction. When clamping fires, the unclamped value is preserved in `payload.raw_clock_ms` and `payload.clock_skew_ms`, so the anomaly is auditable rather than erased. `elapsed_days` is independently floored at 0. The result: **the log is monotonic in `reviewed_at_utc_ms` per device by construction**, which is what makes the canonical order below a genuine total order and not merely usually one.

### Canonical order and replay

```
canonical_order = ORDER BY reviewed_at_utc_ms,
                           COALESCE(session_id, x''),
                           COALESCE(session_seq, 0),
                           event_id
```

Total, deterministic, and identical on every device because every component is in the log.

```
state(card) = fold(apply, NEW, effective_events(card) in canonical_order)
effective_events(card) = events for card
                         MINUS every event cancelled by an effective UNDO (ADR-009)
```

**The materialised `card` row is a cache of this fold, never the source of truth.** That single sentence is what makes the scheduler swappable, makes conflict resolution correct rather than plausible, and gives us an fsck:

- **fsck job**: weekly, on a background thread, on Wi-Fi + charging, replay a random 5% of cards from the log and assert the fold equals the materialised state (after quantisation) and that `stability_after` on each event equals what replay recomputes. Any mismatch is a telemetry event with the divergent card's event ids. This is how we find out that Hermes and V8 disagree, or that someone reintroduced a `Math.random()` fuzz, *before* it becomes a support ticket.
- **Full-replay cost**: 55,000 events ≈ 55 ms of FSRS compute plus one bulk transaction (~2 s for the inserts on a fresh device). Per-card replay is ~40 events ≈ 40 µs.

### Schema evolution policy — additive only, forever

1. New columns are **nullable with a default**, never `NOT NULL` without a default.
2. An existing column's **meaning never changes**. If a field's semantics must change, add a new column and a new `schema_version`.
3. New `kind` values may be added at any time. A reader that encounters an **unknown effective `kind`** must **not** recompute state for any card that event touches — it falls back to the materialised state and flags the card `replay_blocked`. Recomputing while ignoring an event you do not understand is how two app versions silently diverge.
4. Enum values are **append-only integers**. Never renumber, never reuse.
5. `schema_version` is on every row, so a future reader always knows what it is looking at.

### Storage volumes

Row: ~240 B of record + ~150 B across five indexes ≈ **400 B per review on device**.

| Learner | Reviews/day | Per year | 5 years |
|---|---|---|---|
| Default (8 new words/day, steady state, pedagogy §5) | ~150 | 54,750 rows / **22 MB** | 110 MB |
| Heavy (20 new words/day) | ~400 | 146,000 rows / 58 MB | 292 MB |

110 MB after five years on a phone is acceptable and needs no archival tier in v1. If it ever matters, the lever is a compressed `review_log_archive` for rows older than 400 days, which does not change any of the above because replay reads a card's events in order from either table.

On the wire: ~420 B/event as canonical JSON with base64url ids; gzip over a 500-event chunk gives ~130 B/event. **100 events = 42 KB uncompressed, ~13 KB gzipped — comfortably inside NFR-8's 100 KB.** Annually: ~7 MB/user. At 10,000 users that is ~70 GB/year of object storage, roughly **$20/year**. Storage cost is not a consideration; it should never be used as an argument to log less.

## Consequences

**Good**
- The scheduler, the grader, the parameters, the retention target, and the grading UI all become cheap to change — exactly the reversibility pedagogy §7 says we are buying.
- Conflict resolution in v1.1 is a fold, not a merge policy.
- A new grader trained on `latency_ms` + `answer_text` (pedagogy §3) can be backfilled over all history.
- Per-row provenance means an fsck can prove correctness rather than assert it.

**Bad / accepted**
- ~400 B/review on device and 8 columns that v1 never reads (`presented_ms`, `reviewed_ahead`, `error_detail`, `ui_grade`, …). This is deliberate: all of them are free now and impossible to backfill.
- The append-only triggers mean every mutable concern needs its own table. That is a feature; it is also friction the first time someone wants to "just add a flag".
- **We cannot compute PRD §9's metrics from the backup**, because the backup is end-to-end encrypted (ADR-006). A separate telemetry stream is required and is not in the backlog. See `overview.md` §8, item T3 — this is the highest-value finding in this review.
