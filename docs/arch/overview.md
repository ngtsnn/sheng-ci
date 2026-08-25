# Sheng Ci — Architecture Overview

**Owner:** `@sc-tech-lead`
**Status:** Founding technical decisions. Ratifies BA OQ-8 and OQ-11; resets every NFR number the BA marked `[INFERRED]`; resets every effort figure the PO marked as a placeholder.
**Date:** 2026-08-25
**Inputs:** `docs/discovery/daily-review-session.md`, `docs/pedagogy/review-loop.md`, `docs/product/prd-v1.md`, `docs/product/backlog.md`

---

## 0. The shape of the thing, in one paragraph

Sheng Ci is a **local-first mobile app with an append-only event log as its source of truth**. Everything the learner does becomes an immutable event. Card scheduling state is not stored, it is *derived* — a fold of that card's events through a pure, versioned, deterministic scheduler. The server, in v1, is an authentication endpoint and a bucket of opaque encrypted chunks; it runs no domain logic at all. This buys three things the product documents explicitly ask for and which nothing else buys: the scheduler and the grader stay swappable forever (pedagogy §1, §3), multi-device conflict resolution in v1.1 is a fold rather than a merge policy (BA §6.4), and offline is the default code path rather than a fallback (NFR-4).

## 1. Decisions, with reversibility

| ADR | Decision | Reversibility |
|---|---|---|
| [001](adr/001-mobile-app-stack.md) | **React Native + TypeScript + Expo prebuild, Hermes, New Architecture.** One language, and critically *one* FSRS implementation (`ts-fsrs`, MIT, FSRS-6) shared by device, CI and any future server replay. | **Hard.** ~6–9 person-months to re-platform the UI. Hedged: the scheduler, log, replay and data model live in platform-free packages that survive a move. |
| [002](adr/002-local-storage-engine.md) | **SQLite via `op-sqlite`.** Three DB files (user / read-only catalogue / drill). WAL + `synchronous=FULL`. Append-only enforced by triggers. No SQLCipher in v1. | **Medium** for the engine; **cheap** for every pragma and for turning encryption on later. |
| [003](adr/003-review-log-schema.md) | **The review log.** One append-only table, one event stream, self-describing: content-addressed FSRS parameters travel with it, three distinct notions of order, FSRS state quantised to 1e-4 at every boundary, scheduler outputs recorded as a replay oracle. | **Irreversible.** Additive-only forever. This is the decision. |
| [004](adr/004-lexeme-and-card-model.md) | **Lexemes and cards.** Surrogate `lexeme_id` derived deterministically from a normalised `(simplified, traditional, pinyin_key, sense_ordinal)`; structured pinyin with citation and surface tone in separate columns; one card row per (lexeme, card_type) with independent FSRS state; presentation payload snapshotted into user data on word-add. | **Irreversible** for identity, granularity, and the tone split. Cheap for everything downstream. |
| [005](adr/005-scheduler-placement.md) | **Client-authoritative. No server scheduler in v1 or v1.1.** Ratifies OQ-8. Purity is lint- and test-enforced; determinism is proved by 10,000 golden fixtures asserted on both Hermes and Node. | **Asymmetric, deliberately.** Adding server-side *computation* later is cheap (same package runs in Node). Making the server *authoritative* would break NFR-4 — so we chose the direction that stays open. |
| [006](adr/006-offline-backup-and-sync-path.md) | **v1: one-way E2E-encrypted chunked log backup. v1.1: full sync with no migration**, guaranteed by three prohibitions written into v1's ACs. | **Wire format and object layout irreversible**; transport, chunk size and retry cheap. |
| [007](adr/007-unicode-and-chinese-text-handling.md) | **NFC once at the boundary, before identity derivation. Grapheme-safe iteration, lint-enforced. No SIP font in v1**, replaced by a build-time BMP-only catalogue lint. | Normalisation-before-identity **irreversible**; code rules cheap now, expensive to retrofit; the font is one asset — fully reversible. |
| [008](adr/008-corpus-and-audio-distribution.md) | **Catalogue bundled** as a read-only SQLite file with a CDN replacement channel. **Audio: AAC-LC 32 kbps**; TTS for card audio (with a redistribution licence, or human fallback), **human multi-talker for the tone drill**; drill + first 300 words bundled, remainder background-downloaded. | **Cheap technically, expensive contractually.** The licence chosen in month 1 governs the corpus for its life. |
| [009](adr/009-undo-as-compensating-event.md) | **Undo is a compensating event**, never a delete or a mutation, with effectiveness evaluated against the *merged* canonical order. Answers OQ-11. | **Irreversible in shape**; the one-level in-session policy is cheap to widen. |

---

## 2. Layers

```
apps/mobile          React Native UI. The only place React is imported.
  ├── packages/db          SQLite schema, migrations, all SQL. Exposes folded readers only.
  ├── packages/domain      Queue builder · log writer · replay fold · pinyin · Unicode · day_key.
  │                        Zero React, zero platform imports. Runs in Node.
  └── packages/scheduler   FSRS-6 wrapper. Zero I/O, zero Date.now(), zero Math.random().
services/backup      Auth + presigned writes to object storage. Zero domain logic.
services/telemetry   Daily rollup ingest. Separate consent, separate pseudonymous id.
```

`packages/scheduler` and `packages/domain` run unmodified under plain Node and their whole test suite executes in both Node and Hermes in CI. That is what makes the correctness-critical core portable, fast to test, and independent of the UI platform choice.

---

## 3. Expected data volumes

Per learner at the PRD default (8 new words/day, 2 active card types, ~150 reviews/day at steady state — pedagogy §5):

| Thing | Year 1 | Year 5 |
|---|---|---|
| Review events | 54,750 rows | 274,000 rows |
| `review_log` on device (~240 B row + ~150 B across 5 indexes) | **22 MB** | 110 MB |
| `card` rows (2,000 words × 3 types) | 6,000 rows / 1.2 MB | same |
| `user_lexeme_snapshot` | 1.2 MB | same |
| Bundled catalogue (read-only, separate file) | 2.5 MB | same |
| Audio on device (45 MB card + 9 MB drill) | ~54 MB | ~54 MB (150 MB cache cap) |
| **Total device footprint** | **~85 MB** | **~175 MB** |

Heavy learner (20 new words/day, ~400 reviews/day): 58 MB/year of log, ~292 MB after five years. Still acceptable; the lever if it ever matters is a compressed archive table for rows older than 400 days, which changes nothing else because replay reads a card's events in order from either table.

On the wire: **~420 B/event** as canonical JSON, **~130 B/event** gzipped in 500-event chunks. **~7 MB/user/year.** At 10,000 users: 70 GB/year of object storage, **~$20/year**. Storage cost is never a reason to log less.

**Server, v1:** object storage only. There is no `review_log` table on the server, and there cannot be one — the chunks are end-to-end encrypted. See §7.

---

## 4. Query patterns

Four queries matter. Everything else is cold.

### Q1 — Queue construction (≤6/day/learner, on the critical path)

Two phases, so that AC 5-4 ("must not materialise 10,000 cards' content to show 100") is satisfied by construction rather than by care.

**Phase 1 — skinny, index-only, ≤48 bytes per due card:**

```sql
SELECT c.card_id, c.lexeme_id, c.card_type, c.stability, c.last_review_ms, c.due_at_ms
FROM card c
JOIN lexeme_state ls ON ls.lexeme_id = c.lexeme_id
WHERE c.status = 1
  AND c.due_at_ms <= :now
  AND (ls.last_any_review_ms IS NULL OR ls.last_any_review_ms < :now - 86400000)  -- sibling burial
ORDER BY (:now - c.last_review_ms) / c.stability ASC;                              -- see below
```

Served by `ix_card_queue(status, due_at_ms, card_id, lexeme_id, stability, last_review_ms, card_type)` — every projected column is in the index key, so this never touches the table.

**Descending retrievability without computing retrievability.** PRD OQ-3 requires ordering by descending R. In FSRS-6, `R(t,S) = (1 + FACTOR·t/S)^DECAY` with `DECAY` and `FACTOR` derived from the parameter set. Both are **constant across all of one learner's cards at a given `params_id`**, and `R` is strictly decreasing in `t/S`. Therefore **ordering by `(now − last_review_ms)/stability` ascending is exactly equivalent to ordering by R descending** — no `pow()` in SQL, no precomputed column, no approximation. (Cards in NEW/LEARNING have `stability IS NULL` and are ordered separately by the interleaving rule.) If per-card-type parameter sets ever ship (pedagogy §1), partition the sort by `params_id` and merge — noted so it is not discovered later.

**Phase 2 — hydrate only what is shown:** dedupe to one card per lexeme, take the session bound (20 cards, PRD OQ-6), then a single `WHERE lexeme_id IN (…20 ids…)` against `user_lexeme_snapshot`.

Memory: at 10,000 due, phase 1 holds **480 KB** of skinny rows and never a byte of content.

### Q2 — The grade transaction (~150/day/learner, on the critical path)

One transaction, one fsync: `INSERT review_log` · `UPDATE card` (materialised state) · `UPDATE lexeme_state.last_any_review_ms` · `UPDATE session` counters. Budget ≤ 35 ms p95 including fsync.

### Q3 — The new-card throttle (1/session)

```sql
SELECT day_key, count(*) FROM review_log
WHERE kind = 1 AND day_key >= :seven_day_keys_ago GROUP BY day_key;
```
`ix_rl_day` partial index, ~1,050 rows. **<3 ms.**

### Q4 — Catalogue search for word-add (per keystroke, debounced 120 ms)

FTS5 over hanzi (unigram-tokenised), `pinyin_search_u`, `pinyin_search_v`, and gloss. 2,000 lexemes, ~1 MB index. **<5 ms**, budget 50 ms end-to-end.

**Not on the hot path:** replay (on merge and in the weekly fsck), word-level analytics (a 55k-row scan, ~30 ms, background thread, daily), sync (background).

---

## 5. Latency budgets, and the NFR reset the PO asked for

### NFR-1 is replaced by two numbers, because one number was hiding the real problem

The BA's inferred *"p95 < 1000 ms cold start"* is not achievable on the honest p95 Android device, and the reason has nothing to do with our database. React Native + Hermes on a low-end Android needs 600–1,400 ms to reach JS-ready before we run a single query. Our entire data path is ~30 ms of that.

| Stage (true cold start, reference low-end Android) | p50 | p95 |
|---|---|---|
| Process launch → Hermes bundle evaluated | 420 ms | 1,150 ms |
| Open `user.db`, WAL recovery, `ATTACH` catalogue | 8 ms | 20 ms |
| Q1 phase 1 (2,000 due, index-only) | 4 ms | 10 ms |
| Retrievability ordering + sibling dedupe in JS (2,000 rows) | 2 ms | 5 ms |
| Q1 phase 2 hydrate 20 cards | 3 ms | 8 ms |
| First card layout + CJK font ready | 60 ms | 140 ms |
| **Total to first card** | **~500 ms** | **~1,330 ms** |

Audio prefetch for the session runs concurrently and is never on this path.

| ID | Was | **Reset to** |
|---|---|---|
| **NFR-1a** | — | **Warm process, cold DB → first card: p95 < 400 ms.** This is the number our code controls and the one to regression-gate in CI. |
| **NFR-1b** | p95 < 1000 ms cold, < 300 ms warm, 20,000 cards / 2,000 due | **True cold start → first card: p95 < 1,000 ms on the reference mid device (iPhone 13), p95 < 1,800 ms on the reference low-end device (Pixel 6a / Galaxy A54).** Same collection sizes. Name the devices or the number means nothing. |
| **NFR-2** | p95 < 150 ms grade → next card, including the durable write | **Confirmed, and decomposed:** fsync ≤ 25 ms · rest of the transaction ≤ 10 ms · scheduler < 1 ms · React commit ≤ 50 ms · **slack 64 ms**. |
| **NFR-3** | Acknowledged grade survives process kill, 100%, kill-tested | **Confirmed and strengthened.** `synchronous=FULL` extends the guarantee from process death to power loss. Test defined: ≥5,000 randomised `SIGKILL`s injected inside the grade transaction across both platforms, zero acknowledged-grade losses. This harness is a real build item — see §8. |
| **NFR-4** | Full session, zero network calls | **Confirmed.** Enforced structurally: `packages/domain` has no network import available to it. |
| **NFR-8** | 100 review events < 100 KB | **Confirmed with margin** (42 KB raw, ~13 KB gzipped) and **amended as the PRD asked**: content prefetch is budgeted separately at **≤45 MB one-time** (Wi-Fi preferred) and **≤10 MB/week** steady state. |
| **NFR-9** | Every review event retained permanently | **Confirmed**, and made structural by the append-only triggers. |
| **NFR-10** *(new)* | — | **Replay determinism.** Replaying a card's full effective event list reproduces the materialised state exactly after 1e-4 quantisation, on both Hermes and Node. Asserted on 10,000 golden fixtures in CI and by a weekly on-device fsck over a random 5% of cards. |
| **NFR-11** *(new)* | — | **App binary ≤ 60 MB download** (projected ~50 MB), **≤ 200 MB installed** including the optional audio download and a 150 MB audio cache cap. |
| **NFR-12** *(new)* | — | **No review event is written for a card whose stimulus did not render.** A `LISTEN` card with missing audio is removed from the running queue and re-queued; it is never graded. A silent listening card produces a rating that is not a memory measurement and permanently corrupts that card's FSRS estimate. |

---

## 6. Time, and the day model

BA §9 R1–R6 are accepted verbatim and are the strongest part of the discovery work. Three implementation notes that make them true rather than intended:

1. **`day_key` is computed once, at session start, from the timezone read at session start, and stamped on every event in that session** (R4). `tz_offset_min` and `day_start_hour` are stored *on each event* so a `day_key` can always be audited against the rule that produced it — a learner who changes their day-start hour must not retroactively change history.
2. **Scheduling never reads `day_key`** (R6). Structurally enforced: `packages/scheduler` has no `day_key` in its input type. It cannot accidentally use what it cannot see.
3. **Clock clamping** (BA §8.2): `reviewed_at_utc_ms = max(wall_clock, device_high_water + 1)`, with the raw clock preserved in `payload` when clamping fires. This makes the log monotonic per device by construction, which is what makes ADR-003's canonical order a genuine total order.

---

## 7. The finding that changes a plan: §9's metrics are unmeasurable as specified

The PRD asks for two things that are in direct tension and the tension is not called out anywhere:

- §5.10 / OQ-10: v1 ships **one-way *encrypted* backup** of the review log, with no account needed to review.
- §9: success is measured by **WDS-30, calibration RMSE(bins), novel-talker tone ID, backlog incidence, LISTEN share** — every one of which requires reading review history.

If the backup is end-to-end encrypted with a key we do not hold — and it should be — **we cannot compute a single metric in PRD §9 from it.** Day 90 would arrive with the primary metric unmeasurable and the calibration gate (§9.2, which *gates* WDS-30) unevaluable.

**Resolution: two independent streams, and the cheap one is sufficient.**

| | Backup stream | Telemetry stream |
|---|---|---|
| Purpose | durability | measurement |
| Content | the full log, opaque | a **daily rollup**: one row per user per `day_key` — reviews by card type, rating histogram, 10 predicted-vs-actual calibration bins, WDS-30 count, due count, 7-day median completed, drill 4AFC accuracy split by talker-novelty |
| Identity | `user_id` | separate pseudonymous id, unlinkable |
| Consent | account setup | explicit and separate |
| Volume @10k users | 70 GB/yr | 10 MB/day |
| Cost | — | **~3.5 person-weeks** |

The daily rollup computes **every metric in PRD §9** — RMSE(bins) is by definition a binned statistic, and WDS-30 is a count the client already has. Per-review telemetry costs ~6 person-weeks, is materially harder to defend in a privacy review, and answers no question in the current document. **Recommendation: ship the rollup; revisit per-review in v2 when there is a question it cannot answer.**

The other half of this: **the backup requires an account, and accounts are absent from the backlog entirely.** PRD OQ-10 is right that reviewing needs no account; backup necessarily does, and the App Store requires in-app account deletion. That is ~3 person-weeks nobody has budgeted.

---

## 8. Effort reality-check

The PO's placeholder total is **58 person-weeks**, ~6 months at 2.5 engineers. My reset is **~76 person-weeks of engineering before contingency**, and the gap is concentrated in four places: verification apparatus, platform work that is not a feature, a content pipeline that is not engineering at all, and items that are simply missing.

### 8.1 Items whose true cost is materially above their apparent cost

| ID | PO | **Reset** | Where the difference is |
|---|---|---|---|
| **P2** Offline durable session loop | 8 | **12** | The features are ~8 weeks and the PO is roughly right about them. The missing 4 are **verification**. NFR-3 says durability is *"verified by a kill-test in QA, not by inspection"* — that is a device-farm harness that `SIGKILL`s the app at randomised points inside the grade transaction and asserts the invariant over thousands of iterations on two platforms (~2 w). Add property tests over synthetic event sequences for the replay fold, the 10,000-case golden fixtures, and the six timezone/DST ACs in BA §9 (~1 w), plus real cold-start and grade-latency profiling on the reference low-end Android to hit NFR-1b/NFR-2 (~1.5 w). **There is no cheaper version that preserves the value** — the kill test is the thing that finds the bug, and PRD §9.7's guardrail is "reviews lost: 0". The only lever is *sequencing*: land the loop at week 8 and accept NFR-3 as unverified until week 12. |
| **P11** Starter catalogue, 2,000 words | 8 | **2.5 eng + ~6 weeks of a linguist who does not exist** | This is not an engineering item and pricing it as one is the single biggest schedule risk in the plan. Engineering (build pipeline, import, identity lint, packaging, signed delta channel) is ~2.5 w. The mass is **content**: 2,000 correct sense splits (this is ADR-004's identity work, applied 2,000 times by someone who reads Chinese), glosses better than CC-CEDICT's terse ones, structured pinyin with citation *and* lexicalised surface tone, and **one canonical example sentence per word**. CC-CEDICT gives hanzi, numbered pinyin and glosses under CC BY-SA, and does carry `CL:` classifier annotations for many nouns — so measure words are partly free. **Sentences are not.** ~2,000 sentences at ~15/hour for a qualified native editor ≈ 130 hours ≈ 3.5 weeks, plus review ≈ **5–7 weeks of contracted linguist time**, with a 3–6 week contracting lead time in front of it. **This must start in week 1 or it is the launch blocker.** |
| **P1** One-tap word add | 6 | **7.5** | The <5 s / zero-text-fields gate is not the hard part; **sense disambiguation with zero text fields** is. A learner types `xing` and must choose between 行 xíng, 行 háng, 星 xīng, 形 xíng — and by ADR-004 that means choosing a *sense*, not a character. That is a designed interaction, not a list, and it will take ~2 w of iteration with `@sc-design`. Also unspecified anywhere: **does adding a word bypass the throttle?** My ruling — the cards are created immediately, but *introduction* is governed by the throttle ("added; first review tomorrow"), otherwise the product's headline action trivially defeats pedagogy §5's anti-spiral mechanism. Please confirm, `@sc-po`. |
| **G1** Review-log schema | 3 | **5** | The DDL is a day. The semantics are the item: canonical ordering, effective-events, clock clamping, quantisation, content-addressed params, additive-only migration policy, and the fsck job — with the property tests that make any of it trustworthy. It is also the one item where under-investment is unrecoverable. |
| **P9a** Encrypted log backup | 2 | **3.5** | Key management is the cost, not the upload: keygen, Keychain/Keystore with the right accessibility class, Argon2id wrap, recovery-code UX, restore path. And it presupposes an account system that does not exist (below). |
| **P12** Instrumentation | 2 | **3.5** | See §7 — it needs its own pipeline because the backup is unreadable to us. 3.5 is the *cheap* version. |
| **G3** Structured pinyin | 1.5 | **2.5** | The columns are trivial; the **table-driven parser/generator** over the 410-syllable inventory is not (numbered ↔ diacritic ↔ tone-stripped, ü/v/u folding, erhua, ambiguous syllabification like `xian`, the `ê`/`m`/`n` syllables with no precomposed forms). Round-trip property tests over 410 × 5. |
| **P7** Two-button grading + undo | 1 | **2** | The buttons are a day. ADR-009's merge-time effectiveness rule, the ineffective-undo path, and its tests are the rest. |
| **P4** LISTEN + audio prefetch | 4 | **5** | Resumable background transfer is genuinely fiddly on both platforms (iOS `URLSession` background config, Android `WorkManager`), plus LRU/pinning, integrity checks and NFR-12's never-log-a-silent-card rule. |
| **P5** Tone drill | 5 | **3.5 eng + a studio job** | Engineering is ~3.5 w — but note the drill needs **its own scheduler**, not FSRS (it schedules syllable-pair perception, not vocabulary), and no document specifies it. **Unowned design gap → `@sc-pedagogy`.** The 1,800 multi-talker clips are a studio job with 4–8 weeks of lead time. |

### 8.2 Items the PO priced correctly or generously

**P3 FSRS-6: 3 → 2** (a saving — `ts-fsrs` is MIT, FSRS-6, and does the work; the cost is the purity enforcement and the fixtures). **P10 sibling burial: 0.5** — correct, and it is RICE rank 1 for good reason. **P6 throttle: 1.5 → 2.0** (+0.5 for the minutes-not-counts surface). **P8 day boundary: 2 → 1.5** standalone, the rest absorbed into P2 — do not double-count. **P13 leech parking: 1** — correct. **P14 catch-up: 2** — correct, but see the cut below. **G2 lexeme identity: 2** — correct for the schema; its 2,000 applications live in P11. **G4: 2, G5: 0.5, P15: 3** — all correct.

### 8.3 Items missing from the backlog entirely

This is the most consequential part of the reset. None of these are optional and none are in the plan.

| New | Item | Weeks |
|---|---|---|
| **P16** | **Accounts and auth.** Sign in with Apple + Google + email link; in-app account deletion (App Store requirement); the key-wrap flow P9a depends on. | 3 |
| **P17** | **CI/CD and release engineering.** EAS build pipeline, device farm for the NFR-3 kill test and NFR-1b perf gates, crash reporting, OTA policy with the `SCHEDULER_VERSION` guard (ADR-001). | 3 |
| **P18** | **Telemetry pipeline** (split out of P12; counted in P12's 3.5 above). | — |
| **P19** | **Catalogue authoring tooling.** A reviewer-facing tool so linguists write 2,000 sentences without an engineer in the loop. Without it, engineering becomes the content bottleneck for months. | 2 |
| **P20** | **Data export and erasure.** GDPR + App Store. (Anki export is v1.1; *deletion* is a v1 legal requirement.) | 1.5 |
| **P21** | **i18n scaffold** (NFR-7). 0.5 w if done in week 1; ~3 w retrofitted. | 0.5 |
| **P22** | **Onboarding, including the new-words slider with projected steady-state minutes.** PRD D3 makes this a hard AC and calls it *"the cheapest retention intervention in either input document"* — and no backlog item owns it. | 2 |

### 8.4 The number

| | Person-weeks |
|---|---|
| PO placeholder total | 58 |
| Reset of existing items | 63.5 |
| Missing items (P16, P17, P19, P20, P21, P22) | 12 |
| **Engineering subtotal** | **75.5** |
| +20% integration/unknowns (greenfield: the first ~4 weeks produce no user-visible features) | 15 |
| **Total** | **~90** |

At 2.5 engineers and ~80% productive time: **~45 calendar weeks, ≈ 10.5 months**, not 6.

### 8.5 How to get back toward seven months

Ranked by value preserved per week saved.

1. **Defer P14 catch-up mode to v1.1 — save 2 weeks, lose nothing.** Its Reach is scored 0.35; for v1's first 90 days the true reach is ~0.02. The throttle prevents Tom from being *created*, and **a day-1 user cannot arrive with a pre-existing backlog** — there is no history to be behind on. P14 exists for a population that does not exist until v1.1. This is the strongest single cut available and the PO's own framework points at it once Reach is set honestly.
2. **Halve the tone-drill corpus: 3 talkers × ~300 clips, not × ~600 — save ~3 weeks of studio lead time, keep the evidence.** Target the T2/T3 minimal pairs that dominate every published confusion matrix. The load-bearing property in Wang et al. is **multi-talker**, not clip count; cutting talkers would destroy the claim, cutting coverage merely narrows it. Do not cut talkers.
3. **Catalogue 2,000 → 1,200 words — save ~2.5 weeks of linguist time.** This is the PO's own stated fallback and I endorse it over cutting P15. Caveat, stated plainly: catalogue hit rate (§9.5, target ≥90%) is the direct test of the product's core thesis (R3), and a smaller catalogue makes that test harder to pass. So ship the hit-rate instrumentation **first**, in week 6, so we learn early rather than arguing late.
4. **Trim P15's NFR-5 depth as the PO proposed — save 1.5 weeks.** Keep the 44×44 targets and 200% dynamic type; defer switch-control polish. Keep NFR-6 entirely.
5. **Add one engineer for weeks 1–12** to build P16/P17/P19/P20/P21 in parallel with the domain work. Twelve extra person-weeks buys back roughly **five calendar weeks**, because these are the items that are pure parallelism with no dependency on the log or the loop.

Note what cuts 1–4 actually save: **3.5 engineering weeks** (P14's 2 and P15's 1.5) and **~5.5 weeks of non-engineering lead time** (studio and linguist). That gives **~86.5 person-weeks ≈ 43 calendar weeks ≈ 10 months at 2.5 engineers**, or **≈ 31 calendar weeks ≈ 7 months at 3.5 engineers**.

That asymmetry is the point and it is worth stating bluntly: **the backlog cannot be cut into a six-month v1 at 2.5 engineers.** The scope reductions available buy back weeks of *lead time* and a little engineering, not months. Seven months requires the extra engineer; six months requires cutting a ★ item, and the two candidates are P4 (`LISTEN`) and P5 (the drill) — which the PO has explicitly and, in my view, correctly refused, because cutting them turns v1 into Hack Chinese with fewer features.

**And the schedule is not actually engineering-bound.** Two non-engineering lead times sit on the critical path — audio licensing (4–8 weeks, binary outcome) and native-editor contracting (3–6 weeks before content production even begins). Both must start in **week 1**. If they start in month 3, no amount of engineering capacity recovers the date.

### 8.6 Build order

- **Week 1, in parallel with everything:** open the TTS redistribution licensing conversation *and* get a human-recording quote as the hedge; start contracting the native editor.
- **Weeks 1–4:** P17 CI/CD, P21 i18n scaffold, G1 log schema + replay + fsck, `packages/scheduler` + golden fixtures (P3). Nothing user-visible ships. Say so out loud now.
- **Weeks 4–10:** G2/G3/G4/G5 data model, P8 day model, P11 pipeline + P19 tooling, P16 auth.
- **Weeks 8–20:** P2 the loop, then P10 sibling burial the moment the queue and siblings both exist, then P7, P6, P1.
- **Weeks 16–28:** P4 audio, P5 drill, P12 telemetry, P9a backup, P15, P13, P22.
- **Continuous:** the kill-test harness and the perf gates run from week 10, not week 38.

---

## 9. Technical risks, ordered by expected cost

| # | Risk | Expected cost | Mitigation |
|---|---|---|---|
| **R-T1** | **Audio licensing (PRD R1).** Binary outcome, 4–8 week lead time, blocks P4 and P5 — both ★ differentiators. | 6–10 calendar weeks + £6–12k if we fall back to human recording of all card audio | Start in week 1. Run the human-recording quote in parallel, not after. Evaluate Shtooka's CC-licensed Chinese set as a partial hedge for the drill inventory. |
| **R-T2** | **Content capacity for P11.** A 5–7 week linguist workload against a resource that is not in the plan, with contracting lead time in front of it. | Slips the launch date 1:1 | Contract in week 1; ship P19 authoring tooling by week 6 so engineering is never the bottleneck. |
| **R-T3** | **PRD §9 is unmeasurable from an E2E-encrypted backup** (§7). | If unnoticed: day 90 arrives with no learning-outcome data and the calibration gate unevaluable — the entire measurement plan silently fails | Ship the daily-rollup telemetry stream. 3.5 weeks now; unrecoverable at day 85. |
| **R-T4** | **Replay divergence across JS engines.** `exp`/`pow` are not bit-identical between Hermes and V8; compounded over a 40-event fold, v1.1 merges would silently reschedule cards differently on different devices. | Unrecoverable trust damage, and near-impossible to diagnose after the fact | 1e-4 quantisation at every state boundary (ADR-003); deterministic fuzz from `(card_id, reps)`; scheduler outputs stored on every event as a replay oracle; 10,000 golden fixtures asserted on both engines; weekly on-device fsck. All inside G1/P3. |
| **R-T5** | **Accounts and auth are missing from the backlog** and gate P9a, plus App Store account-deletion compliance. | 3 weeks + App Review rejection risk | Add P16; schedule it in the weeks 4–10 platform block. |
| **R-T6** | **NFR-1 on low-end Android is a cold-start problem, not a database problem.** Discovering at week 30 that TTI is 2.2 s means architectural fixes (bundle splitting, deferred DB open, font preload). | 2–4 weeks of late, unplanned work | Name the reference devices now (§5), put a perf gate in CI from week 10, and measure true cold start every build. |
| **R-T7** | **A catalogue republish breaks lexeme identity.** Renumbering a `sense_ordinal` silently reattaches a learner's review history to the wrong sense. Produces no error. | Silent, permanent corruption of the product's most valuable asset | ADR-004 §6's never-renumber invariants, enforced by a build-failing lint; plus `user_lexeme_snapshot` so a learner's cards are self-contained. Free now. |
| **R-T8** | **CC BY-SA contamination (PRD R2).** Glosses derived from CC-CEDICT mixed into the same tables as proprietary sentences and audio, with no per-row provenance, arguably extends share-alike over the whole database. | Legal exposure over the moat | Per-row `source` and `licence` on `lexeme`, `gloss`, `sentence`, `audio_asset`. Makes the separable export a `WHERE` clause. Free now, expensive to backfill. |
| **R-T9** | **`op-sqlite` maturity / abandonment.** | ~1 week to swap to `expo-sqlite` | The schema and all SQL are portable; the risk is bounded by design (ADR-002). |
| **R-T10** | **SIP font / app size** at HSK 6+. | 15–20 MB when it lands | Deferred by the BMP-only catalogue lint; all code is SIP-safe already, so it becomes a pure asset change (ADR-007). |

---

## 10. Open items routed back

| To | Item |
|---|---|
| `@sc-po` | **Does adding a word bypass the new-card throttle?** My ruling: cards are created immediately; *introduction* is throttled. Otherwise the headline action defeats pedagogy §5. Confirm. |
| `@sc-po` | **Accept the E2E-encryption consequence:** a forgotten password plus a lost recovery code means an unrecoverable backup. This needs UI copy, not a footnote. |
| `@sc-po` | **Accept the daily-rollup telemetry design** (§7) and its separate consent, or fund the per-review version at ~6 weeks. |
| `@sc-po` | Confirm the cuts in §8.5, particularly deferring P14 to v1.1. |
| `@sc-pedagogy` | **The tone drill needs its own scheduler and no document specifies it.** FSRS schedules vocabulary items; the drill schedules perception of syllable-pair contrasts. Unowned. |
| `@sc-pedagogy` | Confirm that `surface_tone` scoped to *this lexeme spoken in isolation* (ADR-004 §3) is the right granularity, with sentence-level sandhi living on `sentence`. |
| `@sc-design` | An ineffective undo after a merge can change a visible due date. One line of copy, owned by design (ADR-009). |
| `@sc-dev` | **Verify `Intl.Segmenter` on the pinned Hermes version before writing `graphemeLength`** (ADR-007 §2). Polyfill is ~30 KB if absent. |
| Legal | The three TTS contract clauses in ADR-008, in writing, before any audio is generated. |
