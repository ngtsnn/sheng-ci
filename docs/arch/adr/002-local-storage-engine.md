# ADR 002 — Local storage: SQLite via op-sqlite, WAL, `synchronous=FULL`

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Medium.** The engine choice is cheap to reverse in principle (the schema is plain SQL and the data is exportable) but expensive in practice once there is user data — call it 3–4 person-weeks plus a migration everybody has to run. The *durability settings* inside it are cheap to change at any time.

---

## Context

The local store has to satisfy four things simultaneously:

1. **NFR-3** — an acknowledged grade survives immediate process kill, 100% of the time, verified by a kill test.
2. **NFR-2** — grade → next card in p95 < 150 ms, *including* the durable write.
3. An **append-only** review log that must never be mutated (pedagogy §7.1, backlog G1).
4. A **queue query** over up to 20,000 cards with up to 2,000 due, ordered by descending retrievability, that must not materialise the whole backlog (BA AC 5.4).

Plus a read-only bundled catalogue that has to be updatable without touching user data (ADR-008).

## Options considered

| Option | Verdict |
|---|---|
| **SQLite via `op-sqlite`** (JSI, synchronous, optional SQLCipher/FTS5) | **Chosen** |
| SQLite via `expo-sqlite` | Close second |
| Realm / MongoDB Atlas Device SDK | Rejected |
| WatermelonDB | Rejected |
| MMKV / key-value only | Rejected |
| PowerSync / ElectricSQL / Turso embedded replica | Rejected for v1 |

**`op-sqlite` over `expo-sqlite`:** both are fine and both are JSI-backed on the New Architecture. `op-sqlite` wins on three specifics we actually need — SQLCipher available as a compile flag (so encrypting later is a rebuild, not a rewrite), FTS5 and custom tokenisers compiled in (catalogue search over hanzi and tone-stripped pinyin), and reactive queries. It requires a prebuild, which ADR-001 already commits to. ([op-sqlite docs](https://op-engineering.github.io/op-sqlite/docs/installation/)) Falling back to `expo-sqlite` is a day's work if `op-sqlite` disappoints; the schema and all SQL are unchanged.

**Realm:** MongoDB has announced deprecation of the Atlas Device SDKs and Device Sync. Building a 10-year data asset on a deprecated SDK is not a decision, it is a liability. *(Verify the current EOL date with Legal/Eng before writing any Realm code — the point stands regardless of the exact date.)*

**WatermelonDB:** it is a sync layer with a table-diff protocol bolted onto SQLite. Our sync is an *append-only event stream with no conflicts by construction* (ADR-006). Adopting a diff-and-merge framework to carry a stream that has no merges is pure added complexity, and its ORM would sit between us and the covering-index queries in §3 below.

**PowerSync / Electric / Turso:** all solve bidirectional sync, which is v1.1's problem, and all impose a row-level replication model. Our conflict resolution is *semantic replay through a versioned pure function*, not last-writer-wins over columns. Adopting one of these would mean either fighting it or abandoning the replay model that makes the whole product's scheduler swappable. Revisit only if ADR-006's hand-rolled sync proves harder than budgeted — it is ~80 lines of protocol because the log has no conflicts.

## Decision

### Three database files, not one

| File | Contents | Mode |
|---|---|---|
| `user.db` | `review_log`, `card`, `lexeme_state`, `session`, `settings`, `user_lexeme_snapshot`, `device_state`, `audio_cache` | read-write, WAL |
| `catalogue-<version>.db` | `lexeme`, `pinyin_syllable`, `gloss`, `measure_word`, `sentence`, `lexeme_sentence`, `audio_asset`, FTS5 indexes | **read-only**, `ATTACH`ed |
| `drill.db` | tone-drill item bank and its independent schedule | read-write, WAL |

Separating the catalogue means a catalogue update is an atomic **file swap** — download, verify signature, `DETACH`, swap, `ATTACH` — with zero risk to user data and zero migration. It also means the catalogue can be shipped in the app bundle as a prebuilt asset (ADR-008).

Cross-file foreign keys do not exist in SQLite. That is deliberate: on word-add we **copy** the lexeme's presentation payload into `user_lexeme_snapshot` in `user.db`, so a learner's cards are self-contained and a catalogue update can never silently change what they have been studying. See ADR-004 §5 and ADR-008.

### Durability pragmas

```sql
PRAGMA journal_mode = WAL;          -- concurrent reader during a write; crash-safe
PRAGMA synchronous  = FULL;         -- fsync on every commit
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 3000;
PRAGMA wal_autocheckpoint = 1000;   -- ~4 MB WAL at 4 KB pages
PRAGMA page_size = 4096;            -- set before first write; matches mobile flash pages
PRAGMA temp_store = MEMORY;
PRAGMA mmap_size = 67108864;        -- 64 MB; read path only
```

**Why `FULL` and not `NORMAL`.** In WAL mode, `synchronous=NORMAL` already survives *process* death — the WAL is written with `write()` and the page cache outlives the process — so `NORMAL` technically satisfies NFR-3 as literally written. It does **not** survive kernel panic or power loss. `FULL` adds one `fsync` per commit: measured cost on modern iPhone/flagship Android is 2–8 ms, on cheap eMMC Android up to ~25 ms p95. That is at most 17% of NFR-2's 150 ms budget. Against PRD §9.7's guardrail *"reviews lost to sync/storage failure: 0"* and pedagogy §7's *"treat the log as the product's most valuable asset"*, 25 ms is cheap. **Adopt `FULL`.**

**One fsync per grade, not three.** The whole grade — `INSERT` into `review_log`, `UPDATE` the `card` row's materialised FSRS state, `UPDATE` `lexeme_state.last_any_review_ms`, `UPDATE` `session` counters — is a **single transaction**. This satisfies BA AC 2-3/2-4 (atomic; a crash leaves a complete event or none) and costs one fsync, not four.

**Storage failure is surfaced, never swallowed** (BA §8.2). A failed commit rejects the grade, keeps the card in the queue, and shows the learner an error. There is no code path that returns success on a failed write.

### Append-only enforcement

```sql
CREATE TRIGGER trg_review_log_no_update BEFORE UPDATE ON review_log
  BEGIN SELECT RAISE(ABORT, 'review_log is append-only'); END;
CREATE TRIGGER trg_review_log_no_delete BEFORE DELETE ON review_log
  BEGIN SELECT RAISE(ABORT, 'review_log is append-only'); END;
```

This means **no mutable column may live on `review_log`** — including a `synced` flag. Sync progress lives in `device_state.synced_through_seq` (ADR-006), which is a single-row watermark, so the log genuinely never takes an `UPDATE`.

Erasure (GDPR / App Store account deletion) is not an in-log redaction. It deletes the entire `user.db` locally and the entire user prefix server-side. "Reset progress" is a `RESET` event appended to the log, never a delete (pedagogy §7.1).

### Encryption at rest

**v1 does not use SQLCipher for `user.db`.** Rationale: iOS file protection (`NSFileProtectionCompleteUntilFirstUserAuthentication` — needed so background sync can still write) and Android File-Based Encryption already protect the file at rest; the data is a learner's vocabulary list, not credentials or health data; and SQLCipher costs 5–15% on the read path and complicates WAL. The **backup** is end-to-end encrypted (ADR-006) — that is where the real exposure is.

`op-sqlite` exposes SQLCipher as a compile flag, so turning it on later is a rebuild plus a one-time re-encrypt on next launch. **Reversibility: cheap.** Revisit if the threat model changes (shared devices, enterprise, or if `answer_text` ever holds anything sensitive).

### Backup exclusion

`user.db`, `-wal` and `-shm` are marked **excluded from iCloud/Google auto-backup**. Our backup is the encrypted log stream (ADR-006). A platform file-level backup of a WAL-mode SQLite database restored onto a *second* device would duplicate a `client_id` and a `device_seq` space, which is the one thing that corrupts the sync cursor. Excluding it removes the failure mode entirely; `device_state.client_id` is regenerated if the file is ever seen on a device whose install id does not match.

## Consequences

- Up to ~25 ms p95 of the 150 ms grade budget goes to `fsync`. Budgeted in `overview.md` §5.
- The kill-test harness (NFR-3) is a real build item, ~1.5–2 person-weeks, and is the single most under-priced line in the backlog's P2. See `overview.md` §8.
- Catalogue updates are trivially safe; catalogue *identity* changes are not (ADR-004 §3, the never-renumber invariant).
- We keep the option to encrypt locally without a data migration.
