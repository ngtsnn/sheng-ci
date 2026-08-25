# ADR 006 — Offline, one-way encrypted backup in v1, and the no-migration path to full sync in v1.1

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** The **wire format and object layout are irreversible** once v1 ships (v1.1 must read what v1 wrote). The **transport, retry policy, chunk size and backoff** are all cheap to change.

---

## Context

PRD §5.10 cuts full bidirectional sync from v1: *"v1 is single-device, local-first, with one-way encrypted backup of the review log. Full sync is v1.1."* Backlog item 3 of v1.1 is *"Full bidirectional multi-device sync — idempotent upload, deterministic replay-based conflict resolution."*

The requirement I have been given is that v1.1 must arrive **without a migration**. That is achievable, and the way to achieve it is to notice that v1's upload and v1.1's sync are the *same* write path — v1.1 only adds a read path. So the whole job is: make v1 write what v1.1 will need to read, and forbid the three shortcuts that would make that impossible.

## The three prohibitions that constitute the no-migration guarantee

Write these into v1's acceptance criteria. They cost nothing in v1 and they are the entire difference between "v1.1 is a download path" and "v1.1 is a migration".

1. **Never a global sequence.** Every event's sync position is `(client_id, device_seq)`. A single global counter is the natural v1 shortcut (there is only one device!) and it is unrecoverable, because a second device cannot be given a slice of a counter that has already been consumed.
2. **Never a per-user-only object path.** Objects live at `{user_id}/{client_id}/{from_seq}-{to_seq}.chunk`. Dropping `client_id` because v1 has one device makes a second device's chunks collide with the first's.
3. **Never garbage-collect, compact, or rewrite chunks.** Not even "the client already has these". v1.1's merge reads the full history of every foreign device; a compaction pass in v1 destroys it.

A fourth, softer one: **v1 must not assume a single writer anywhere in the code.** The merge function is written and tested in v1 even though nothing calls it — it is ~100 lines and it is what proves the format is sufficient.

## Decision

### Offline behaviour (v1, and unchanged in v1.1)

- Every session runs entirely from `user.db`. Zero network calls on the review path. Sync is strictly background and is never awaited by any UI transition (NFR-4, BA AC 7-1).
- The blocked state (BA AC 7-6, first-run device with no data and no network) is **unreachable in v1**: the starter catalogue is bundled in the binary and no account is required to review (PRD OQ-10). We still implement the state — it becomes reachable in v1.1 for a fresh device restoring an existing account — but it is not on any v1 path.
- Sync timeout **10 s**, then treat as failed and fall back (BA §8.3, captive portals). Backoff 5 s → doubling → 5 min cap, plus a trigger on network-becomes-available and on app-foreground.
- The learner is warned only when the oldest unsynced event is **> 7 days old** or the unsent count exceeds **5,000** (BA AC 7-4). Never on a transient failure.

### The outbox is a watermark, not a table

Because `review_log` is append-only and takes no `UPDATE` (ADR-002), sync state cannot live on the row. It does not need to:

```sql
-- one row, in user.db
device_state(client_id, device_seq_next, synced_through_seq, max_reviewed_at_ms, …)
```

Everything with `device_seq > synced_through_seq` is unsent. `device_seq` is dense and monotonic, so:

- retry is "re-read from the watermark" — no per-row bookkeeping, no lost-update races;
- gaps are impossible by construction, and *detectable* by the server (`from_seq` must equal the previous chunk's `to_seq + 1`);
- the outbox costs zero bytes and zero writes beyond one integer per successful chunk.

### Chunks

An upload unit is an immutable **chunk**: at most **500 events** or **5 minutes** of accumulation, whichever comes first, flushed also on app-background and on session-complete.

```
plaintext = gzip(canonical_json({
  v: 1,
  client_id, from_seq, to_seq,
  params: [ …any fsrs_params rows referenced by these events and not yet uploaded… ],
  events: [ …review_log rows, field names stable forever… ]
}))
chunk     = nonce(24B) || XChaCha20-Poly1305(K_log, nonce, plaintext, aad = user_id||client_id||from_seq)
```

`fsrs_params` rows travel **with** the chunk that first references them. A log whose parameters arrive separately is a log that can be un-replayable for the duration of a partial sync (ADR-003).

Canonical JSON (sorted keys, no insignificant whitespace, integers as integers) so that a chunk is byte-reproducible and the AAD binds it to its position.

Size: ~420 B/event raw, ~130 B/event gzipped. A 500-event chunk ≈ **65 KB**. A default learner (150 reviews/day) produces ~1 chunk every 3.3 days plus session-boundary flushes; call it **~6 small chunks/day**, ~7 MB/year.

### Encryption

- **XChaCha20-Poly1305**, 24-byte random nonce per chunk. XChaCha specifically because its 192-bit nonce makes random nonces collision-safe without a counter we would have to keep durable and correct across restores.
- `K_log`: 32 random bytes, generated on first run, held in the iOS Keychain (`kSecAttrAccessibleAfterFirstUnlock`, so background upload works while the device is locked) / Android Keystore.
- `K_log` is wrapped with a key derived from the account credential via **Argon2id** and the wrapped blob is uploaded. A new device can therefore restore with the password alone.
- A **24-word recovery code** is shown once at account creation, wrapping `K_log` independently. Without it, a forgotten password means the backup is unrecoverable — that is the honest price of end-to-end encryption and the PO should sign it explicitly.

**The consequence that must not be missed: we cannot read the backup, so we cannot compute any of PRD §9's metrics from it.** WDS-30, calibration RMSE, backlog incidence, LISTEN share and novel-talker tone accuracy all require reading review history. A separate telemetry stream is therefore mandatory, not optional. See §"Telemetry is a second stream" below and `overview.md` §8 item T3.

### Object layout and idempotency

```
s3://shengci-logs/{user_id}/{client_id}/{from_seq:012d}-{to_seq:012d}.chunk
s3://shengci-logs/{user_id}/{client_id}/keywrap.bin
s3://shengci-logs/{user_id}/manifest.json          -- {client_id: max_seq, updated_at}
```

- Uploads use `If-None-Match: *` (write-once). A retried upload of an already-stored chunk returns 412 and is treated as **success**. Idempotency (BA AC 7-3) is thereby a property of object storage, not of an application dedupe table. Nothing can produce a duplicate because the object key is derived from the sequence range.
- Zero-padded sequence numbers so lexicographic listing equals numeric ordering.
- The server never decrypts, never parses, and holds no domain logic (ADR-005).
- `manifest.json` is not needed in v1 — it is written anyway, because it is what lets a v1.1 device discover peers with one GET instead of a LIST over a large prefix.

Storage cost: ~7 MB/user/year → 10,000 users ≈ 70 GB/year ≈ **$20/year**. This is not a constraint and must never be used as an argument to log less.

### What v1.1 adds — and it is only this

1. **A download path.** `GET manifest.json` → for each foreign `client_id`, LIST/GET chunks with `to_seq > my watermark for that client` → decrypt → insert into `review_log` ignoring rows whose `event_id` already exists.
2. **A merge.** Collect the distinct `card_id`s touched by newly-inserted events; for each, `replay()` from `CARD_CREATED` in canonical order; rewrite the materialised `card` row and `lexeme_state`. Resolve `UNDO` effectiveness against the *merged* order (ADR-009).
3. **Settings sync.** The one genuinely mutable shared state (day-start hour, desired-retention mode, new-words/day). Per-field last-writer-wins with a `(reviewed_at_utc_ms, client_id)` tiebreak. Bounded, ~12 fields, not worth a CRDT.

**There are no conflicts on the log.** Two devices write to disjoint `(client_id, device_seq)` spaces and never touch each other's rows. Conflicts exist only in *derived* state, and derived state is a fold. This is the entire payoff of ADR-003.

**Merge cost.** A device that has been offline a week merges ~1,000 events touching ~600 cards: 600 × ~40 events × ~1 µs ≈ **25 ms** of FSRS compute, plus one bulk transaction. A brand-new device replaying a 55,000-event history: ~55 ms of compute, ~2 s for the inserts. Both fine. (v1.1's optional server-side validation replay, ADR-005, exists to skip even that.)

**Sessions are never synced** (BA §8.4). A session is device-local; only its `session_id` appears on events, for reconstruction and analytics. Device B never resumes device A's session (BA AC 6-5).

### Telemetry is a second stream, and it is not in the backlog

Because the backup is opaque to us, PRD §9 needs its own path. Two options:

| | Per-review telemetry | **Daily rollup (recommended)** |
|---|---|---|
| Payload | one row per review: `{pseudo_uid, card_type, rating, elapsed_days, scheduled_days, stability_before, difficulty_before, params_id, hour_bucket}` — no lexeme, no answer text, no fine timestamps | one row per user per `day_key`: reviews by card type, rating histogram, 10 predicted-vs-actual calibration bins, WDS-30 count, due count, 7-day median completed, drill 4AFC accuracy by talker-novelty |
| Volume @10k users | ~60 B × 150/day = 90 MB/day, 33 GB/year | ~1 KB/user/day = 10 MB/day |
| Computes §9.1 WDS-30 | yes | yes |
| Computes §9.2 calibration RMSE | yes, unbinned | yes, at 10 bins — which is what RMSE(bins) *is* |
| Computes §9.3 novel-talker tone ID | yes | yes |
| Computes §9.6 backlog incidence | yes | yes |
| Privacy review | hard | easy |
| Build cost | ~6 person-weeks | **~3.5 person-weeks** |

**Recommendation: ship the daily rollup in v1.** It computes every metric in PRD §9 — RMSE(bins) is literally a binned statistic — and costs 40% of the alternative. Per-review telemetry is a v2 decision that should be made when there is a question the rollup cannot answer. Consent is explicit and separate from the backup consent, and the pseudonymous id is unlinkable to the backup's `user_id`.

## Consequences

**Good**
- v1's backup and v1.1's sync are one format, one layout, one key hierarchy. v1.1 is a download path and a fold, not a migration.
- Idempotency and gap detection come from the storage layer and the sequence design rather than from application code.
- The server has no domain logic and cannot be a source of scheduling bugs.

**Bad / accepted**
- E2E encryption means a lost password + lost recovery code = lost backup. Unavoidable; must be stated in the UI, not buried.
- It also means telemetry is a separate build item that the backlog does not currently contain.
- **Accounts and auth are a prerequisite for backup and are entirely absent from the backlog.** PRD OQ-10 correctly says no account is needed to *review*; backup necessarily needs one, and the App Store requires in-app account deletion. ~3 person-weeks, see `overview.md` §8.
- v1 ships a merge function nobody calls. That is the point, and it is ~100 lines.
