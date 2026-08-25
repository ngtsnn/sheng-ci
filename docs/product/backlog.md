# Sheng Ci — Prioritised Backlog

**Owner:** `@sc-po`
**Status:** Live. Reordered whenever a score input changes.
**Date:** 2026-08-25
**Traces to:** `docs/product/prd-v1.md`, `docs/discovery/daily-review-session.md`, `docs/pedagogy/review-loop.md`

---

## 1. Framework: RICE, with an irreversibility gate

**RICE** = (Reach × Impact × Confidence) ÷ Effort.

| Input | Scale |
|---|---|
| **Reach** | Fraction of v1 learners affected, 0–1. Not a raw user count — we have no users. |
| **Impact** | 0.25 minimal · 0.5 low · 1 medium · 2 high · 3 massive |
| **Confidence** | 0–1. Evidence-backed → 0.9–1.0; reasoned → 0.7–0.85; guessed → ≤0.6 |
| **Effort** | Person-weeks. **All effort figures are `@sc-po` placeholders and must be reset by `@sc-tech-lead`.** |

### The gate, and why RICE alone is wrong here

RICE prices value against cost. It cannot price a **one-way door** — a decision whose later reversal costs every existing user their history. Pedagogy §7 names five such decisions. Their RICE scores understate them by an unbounded factor, because the denominator of "migrate later" is not effort, it is *impossible*.

So: **any item on pedagogy's irreversible list ships in v1 regardless of its RICE score.** These are marked `GATE`. They are not prioritised against feature work; they precede it. This is an explicit admission that the framework does not cover them, not a fudge of the numbers.

Everything else is ordered by RICE, then adjusted into a build order that respects dependencies. Where build order diverges from RICE rank, the reason is stated — an unexplained reorder is not a decision.

---

## 2. v1 backlog — build order

**The one thing (PRD §2):** adding a word costs one tap and produces a complete, correctly-built, offline-playable multi-modal card set. Items marked ★ are the ones that make that true. If any ★ item is cut, v1 is not worth shipping.

| # | ID | Item | R | I | C | E | **RICE** | RICE rank | Size | Traces to |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **G1** `GATE` | **Immutable review-log schema.** Append-only. All pedagogy §7 fields + BA's `review_event`. Never mutated, never deleted (tombstone on erasure). | 1.0 | 3 | 1.0 | 3 | **1.00** | 3= | L | Ped §7.1; BA §4 |
| 2 | **G4** `GATE` ★ | **Card granularity.** One card row per (word, card_type) with independent FSRS state. `RECOGNIZE`/`LISTEN` active; `PRODUCE` rows created and locked. | 1.0 | 2 | 1.0 | 2 | **1.00** | 3= | M | Ped §2; PRD D1; OQ-7 |
| 3 | **G3** `GATE` | **Structured pinyin.** `[{initial, final, citation_tone}]` per syllable; citation tone stored separately from surface tone. | 1.0 | 1 | 0.9 | 1.5 | **0.60** | 9 | M | Ped §4, §7.4; PRD D2 |
| 4 | **G5** `GATE` | **Simplified/traditional as a per-word field**, not a per-user global. | 0.3 | 1 | 0.9 | 0.5 | **0.54** | 10 | S | Ped §7.5 |
| 5 | **G2** `GATE` | **Lexeme identity** keyed on `(simplified, traditional, pinyin, sense_id)`. Homographs (行 xíng/háng, 长 cháng/zhǎng) are different words. | 1.0 | 1 | 0.9 | 2 | **0.45** | 12= | M | Ped §7.3 |
| 6 | **P3** ★ | **FSRS-6 scheduler.** Published 21 defaults, desired retention 0.90, versioned, pure, deterministic, replayable. Satisfies the BA's §6 contract in full. | 1.0 | 2 | 0.95 | 3 | **0.63** | 8 | M | Ped §1; BA §6; OQ-1 |
| 7 | **P2** ★ | **Offline-first durable session loop.** US-1/2/3/6/7. Atomic grade+reschedule write; crash-safe resume; queue snapshot; NFR-1/2/3. | 1.0 | 3 | 0.95 | 8 | **0.36** | 15 | L | BA US-1,2,3,6,7 |
| 8 | **P11** ★ | **Starter catalogue: 2,000 words** (HSK 1–3 + top-2000 frequency) with gloss, structured pinyin, measure word, canonical sentence, audio. Bundled in the binary. | 1.0 | 3 | 0.8 | 8 | **0.30** | 16= | L | PRD §2, R3; OQ-10 |
| 9 | **P1** ★ | **One-tap word add → complete card set.** Zero text fields. <5 s to scheduled-with-audio-offline. | 1.0 | 3 | 0.9 | 6 | **0.45** | 12= | L | **PRD §2** |
| 10 | **P7** | **Two-button grading + undo.** Again/Good → FSRS 1/3; 4-value stored; 4-button as off-by-default advanced setting. Undo = compensating `review_undo` event, one level, in-session. | 1.0 | 1 | 0.9 | 1 | **0.90** | 5= | S | Ped §3; OQ-11 |
| 11 | **P10** | **Sibling burial.** Never show two cards of one word within a session; minimum 1-day gap between sibling reviews. | 1.0 | 1 | 0.8 | 0.5 | **1.60** | **1** | S | Ped §2 |
| 12 | **P6** ★ | **Load-based new-card throttle + minutes-not-counts UI.** 0/50/100% against the 7-day median completed. New-words slider shows projected steady-state minutes. No raw counts anywhere. | 1.0 | 2 | 0.85 | 1.5 | **1.13** | **2** | S | Ped §5; PRD D3, C1, C2 |
| 13 | **P4** ★ | **`LISTEN` card type + offline audio prefetch.** Audio cached with the queue; ~60 MB for 2,000 words. Word-alone audio for first ~3 reviews, then in-sentence. | 1.0 | 2 | 0.75 | 4 | **0.38** | 14 | M | Ped §2, §6; OQ-12 |
| 14 | **P12** | **Instrumentation.** WDS-30, calibration RMSE by card type, backlog incidence, novel-talker tone ID, catalogue hit rate, recognition→production lag, session completion by length. | 1.0 | 2 | 0.9 | 2 | **0.90** | 5= | M | Ped §9; PRD §9 |
| 15 | **P8** | **Day boundary and timezone model.** BA §9 R1–R6 verbatim. 04:00 default, configurable, TZ frozen at session start. | 1.0 | 1 | 0.95 | 2 | **0.48** | 11 | M | BA §9; OQ-5 |
| 16 | **P9a** | **One-way encrypted review-log backup.** Not sync. Protects the asset (Ped §7) against device loss without building bidirectional merge. | 1.0 | 2 | 0.9 | 2 | **0.90** | 5= | S | Ped §7; PRD §5.10 |
| 17 | **P5** ★ | **Tone perception drill.** Multi-talker minimal-pair 4AFC, independent schedule, immediate corrective feedback. Seeded from a population confusion prior. | 0.8 | 2 | 0.7 | 5 | **0.22** | 20 | M | Ped §4; PRD D2, §9.3 |
| 18 | **P15** | **Accessibility + CJK typography.** NFR-5 (screen reader, keyboard/switch, 44×44 pt, 200% dynamic type) and NFR-6 (simplified/traditional, tone-marked pinyin `lǜ`/`ǘ`, extension-B glyphs, declared fallback chain). | 1.0 | 1 | 0.9 | 3 | **0.30** | 16= | M | BA NFR-5, NFR-6 |
| 19 | **P14** | **Backlog catch-up mode.** Bounded 60 cards / 15 min, ordered by **descending retrievability**. "Reschedule my backlog" preserves FSRS state; no reset button. | 0.35 | 2 | 0.7 | 2 | **0.245** | 18 | S | Ped §5; BA US-5; OQ-3 |
| 20 | **P13** | **Leech detection and parking.** 6 lapses → out of the normal queue, parked plainly. **Never auto-suspend.** Full re-teach flow is v1.1. | 0.3 | 1 | 0.8 | 1 | **0.24** | 19 | S | Ped §5; PRD §4.5 |

**Placeholder effort total: ~58 person-weeks.** At 2.5 engineers that is roughly six months. If `@sc-tech-lead` returns a materially larger number, the first things to go are P15 scope (keep NFR-6, defer parts of NFR-5 — though not the 44×44 targets) and P11 catalogue size (2,000 → 1,200 words), in that order. **P5 and P4 are not cut** — they are the differentiator, and cutting them turns v1 into Hack Chinese with fewer features.

### Where build order diverges from RICE rank, and why

- **P10 sibling burial is RICE rank 1** (0.5 weeks, prevents silent corruption of every stability estimate) but sits at build position 11. It cannot be built before the queue exists (P2) or before cards have siblings (G4). It is the first thing built once both land.
- **P6 throttle is RICE rank 2** but needs the review log (G1) and `day_key` (P8) for its trailing median. It is scheduled as early as its dependencies allow.
- **The five GATE items lead the build despite mediocre RICE scores** (0.45–1.00). That is the point of the gate — see §1.
- **P5 tone drill is RICE rank 20 — last — and still ships.** Its low score is an artefact: Reach 0.8 and Confidence 0.7 reflect genuine uncertainty about voluntary engagement (PRD §11.1), and Effort 5 is real. But it is the only item in v1 that produces a learning-outcome claim independent of our own scheduler, and it is the one thing on this list that no competitor has. RICE prices features; it does not price *positioning*. Overridden knowingly.
- **P9a backup is RICE rank 5= but late in the order** because it depends on a stable log schema having survived first contact with the loop.

---

## 3. Release milestones

**v1 — the vocabulary habit that already knows Chinese.**
Ships when all 20 items above are done and the §2 gate holds: median <5 s from unknown word to scheduled-with-audio-offline, zero text fields.

**⚠ Release blocker carried on v1, not v1.1:** `PRODUCE` unlocks at `RECOGNIZE` stability ≥21 days. **The v1.1 `PRODUCE` player must ship by `first_production_user_date + 21 days`.** Tracked here because a v1.1 slip creates a v1 defect — cohort 1 accumulating cards they cannot review. (PRD D1, R4.)

**v1.1 — tone, honestly graded.** In order:
1. **`PRODUCE` typed grader** — tone-aware, tone-mismatch = rating 1, sandhi-lenient, edit-distance-1 typo tolerance, manual override. `error_type=TONE` with `expected_tone`/`given_tone`/`syllable_index`. **Dated blocker above.**
2. Per-user 4×4 tone-confusion matrix; drill retargets from the population prior to the learner's own matrix.
3. Full bidirectional multi-device sync — idempotent upload, deterministic replay-based conflict resolution (BA US-7 AC-5, §8.4).
4. Leech **re-teach** flow — components, mnemonic, audio, sentence, reintroduce as new.
5. Anki export (data-portability commitment; import remains a non-goal).

**v2 — depth.**
`CLOZE` promotion at stability ≥60 days · Sheng Ci population FSRS parameter set (needs ~100 active users) · per-user FSRS optimisation (needs 2,000 reviews/user, re-run monthly, per card type) · latency-and-answer-text-based auto-grader trained on the v1 log · `WRITE` as opt-in.

---

## 4. Not being built (PRD §5)

Handwriting/`WRITE` · grammar or courses · graded reading library · sentence mining from arbitrary media · pronunciation *production* scoring · streaks, leaderboards, guilt notifications · social features and shared decks · being a dictionary · Anki import · multi-device sync in v1 · web app or server-side scheduler · Cantonese or traditional-only · a free tier with unlimited words · review-ahead (BA AC 4-2, cut) · a hard review cap (BA OQ-6, overridden).

Reasons are in PRD §5 and §6. Items are listed here so nothing arrives in a sprint by accident.

---

## 5. Blocked on other roles

| Item | Blocked on | Question |
|---|---|---|
| All effort figures | `@sc-tech-lead` | Reset every E value. Mine are placeholders. |
| P2, P9a | `@sc-tech-lead` | Ratify OQ-8 (client-authoritative, server as log). Durable append-only local storage design. |
| P4 | `@sc-tech-lead` | Offline audio cache: eviction policy, prefetch trigger, 60 MB budget for 2,000 words. |
| P7 | `@sc-tech-lead` | `review_undo` compensation semantics against replay (BA §6.4). |
| P2 §8.1 | `@sc-pedagogy` | Confirm max 3 presentations of one card per session (BA proposed 10; too loose for a 5-min session). |
| P5 | `@sc-pedagogy` | Drill trigger threshold; the population tone-confusion prior to seed from. |
| P5, P11 | Content/audio | ~1,800 multi-talker clips (3 talkers × ~600 toned syllables); 2,000-word catalogue. |
| P11 | Legal | CC-CEDICT CC BY-SA 4.0 share-alike scope; Tatoeba attribution; redistributable TTS licence. |
| P6, P12 | `@sc-design` | Minutes-not-counts UI (PRD C1/C2); new-words slider with projected steady-state minutes. |
| P15 | `@sc-design` | NFR-5 realisation; the two distinct empty states (BA AC 4-1 vs 4-3). |
