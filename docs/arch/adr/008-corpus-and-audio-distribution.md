# ADR 008 — Corpus shipping and the audio strategy (answers OQ-12)

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Cheap** technically — bundled↔downloaded is a build-config change, the codec is a re-encode, the cache policy is a constant. **Expensive contractually** — the audio licence chosen in month 1 determines what we may redistribute for the life of the corpus, and re-recording is a budget line, not a rebuild.

---

## Context

PRD §2's gate: *"median time from 'learner sees an unknown word' to 'word is scheduled, with audio, offline' is under 5 seconds."* Audio is not decoration; `LISTEN` is a launch card type and *"a listening card that needs a network is not a card"* (PRD OQ-12).

PRD R1 is flagged **High**: Tatoeba audio licences are per-contributor and default to non-reusable outside Tatoeba; Pleco's TTS cannot leave Pleco. So `LISTEN` audio must be TTS we are licensed to redistribute, or originated by us.

PRD R2: CC-CEDICT is CC BY-SA 4.0. Our derived lexical layer inherits share-alike; authored sentences, audio and the drill corpus must stay separable.

## Decision — the catalogue

### Bundled, as a prebuilt read-only SQLite file, with a CDN delta channel

- The 2,000-word starter catalogue ships **in the app binary** as `catalogue-<version>.db`, `ATTACH`ed read-only (ADR-002). Size: **~2.5 MB** (~700 KB compressed in the bundle).
- Bundling is what makes PRD OQ-10 true — no account, no network, a complete first run — and it makes BA AC 7-6's blocked state unreachable in v1.
- Updates ship as a **signed full replacement** over CDN (it is 2.5 MB; a delta format is not worth building) applied by download → verify Ed25519 signature → `DETACH` → atomic file swap → `ATTACH`. Zero risk to user data because it is a different file.
- **We do not bundle CC-CEDICT.** PRD §5.8 makes "being a dictionary" a non-goal and deep-links to Pleco. Full CC-CEDICT would be ~20 MB with FTS5 for a capability we have explicitly conceded. If catalogue hit rate (PRD §9.5, target ≥90%) comes in low, growing the *curated* catalogue is the response, not shipping a dictionary.
- Catalogue rows are never referenced directly by a learner's cards — the presentation payload is snapshotted into `user.db` on word-add (ADR-004 §5), so a catalogue swap cannot break a deck or silently change a studied stimulus.
- The catalogue build enforces the identity invariants (ADR-004 §6) and the BMP-only character lint (ADR-007 §4).

### Search

FTS5 over `simplified`, `traditional`, `pinyin_search_u`, `pinyin_search_v`, and English gloss, with a custom tokeniser that unigram-tokenises hanzi and word-tokenises Latin. At 2,000 lexemes the index is ~1 MB and a query is **<5 ms**; debounce input at 120 ms and budget 50 ms end-to-end for keystroke-responsive search.

## Decision — audio

### Three needs, three different answers

| Need | Count | Source | Where it lives |
|---|---|---|---|
| **Word audio** for `LISTEN` front (first ~3 reviews) and `RECOGNIZE` back | ~2,000 | **Licensed TTS, rendered offline at build time** | first 300 bundled, rest CDN |
| **Sentence audio** for `LISTEN` (after ~3 reviews) and card backs | ~2,000 | Same TTS pipeline | first 300 bundled, rest CDN |
| **Tone-drill stimuli** (4AFC minimal pairs) | ~1,800 (3 talkers × ~600) | **Human recorded, work-for-hire, full assignment** | **bundled** |

**Why the drill must be human and the cards may be TTS.** The entire evidentiary basis for the drill (Wang et al. 1999, +25 points on a *novel talker*) is that generalisation is driven by **talker variability**. A single TTS voice is one synthetic idiolect; three of them are three synthetic idiolects with correlated artefacts. The drill is PRD §9.3's differentiator metric and the one claim no competitor can make — it does not get TTS. Card audio has a lower bar: it must be intelligible and tone-correct, not perceptually varied.

### The licensing decision, and it must be made in week 1

Whichever TTS is chosen, the contract must grant, in writing:

1. **redistribution of the generated waveforms** as static assets in an app binary and on our CDN,
2. **indefinite offline caching** on end-user devices,
3. **no per-play reporting or runtime call requirement.**

A runtime TTS API is disqualified outright: it breaks NFR-4, breaks the <5 s gate offline, and per-request licences almost always forbid caching — which is the whole requirement.

**If no such contract can be obtained, the fallback is human recording of the card audio too.** At ~200 usable clips per studio hour, 2,000 words + 2,000 sentences ≈ **40 studio hours plus editing, on the order of £6–12k and 4–8 weeks of lead time**. That is the number the PO needs in order to decide, and it is why the licensing conversation starts in week 1 rather than month 4. It is the top schedule risk in this architecture (`overview.md` §9, R1).

Worth a legal look as a hedge: **Shtooka**'s Chinese recordings are CC BY / CC BY-SA with real human talkers. Coverage and quality are uneven, but as a partial source for the *drill* syllable inventory it could remove weeks from the critical path. Tatoeba remains ruled out per PRD R1.

### Codec: AAC-LC 32 kbps mono in `.m4a`

Boring beats novel. Opus at 24 kbps is ~30% smaller and is the technically better codec, but Opus-in-Ogg is not decodable by AVFoundation on iOS without a bundled decoder or a CAF repackage — an avoidable platform trap on the one asset class that must never fail to play. AAC-LC is hardware-decoded on both platforms, which also means lower battery on a 20-card listening session.

| Asset | Duration | Size @32 kbps |
|---|---|---|
| Word clip | ~1.2 s | ~4.8 KB |
| Sentence clip | ~4 s | ~16 KB |
| Drill stimulus | ~1.2 s | ~4.8 KB |

- Card audio, 2,000 words: 2,000 × (4.8 + 16) ≈ **42 MB**, ~45 MB with container overhead. **Inside PRD OQ-12's 60 MB budget with 25% headroom.**
- Drill audio, 1,800 clips: **~9 MB**.

Revisiting Opus in v1.1 saves ~13 MB and is a re-encode plus a decoder dependency. Reversible.

### Bundle vs download: the split

Shipping all 45 MB of card audio in the binary would put the install at ~95 MB, which measurably hurts install conversion and triggers iOS cellular-download friction. Downloading all of it breaks first-run offline. So:

- **Bundled in the binary:** tone-drill audio (~9 MB) + card audio for the **first 300 catalogue words** (~7 MB).
- **Downloaded on first Wi-Fi:** the remaining ~1,700 words' audio (~38 MB), resumable, background, integrity-checked.

300 words is **~5 weeks of study at the default 8 words/day** — comfortably longer than any realistic activation window (PRD §9.5 measures activation at 24 h). So a first-run device that never sees a network still has a complete, correct, audio-complete experience, and BA AC 7-6 stays unreachable.

**Estimated app binary: ~30 MB RN shell + 2.5 MB catalogue + 9 MB drill + 7 MB seed audio ≈ 50 MB download**, well under iOS's cellular limit.

### The audio cache (PRD OQ-12 / backlog "blocked on tech-lead")

Audio lives **on the filesystem, not in SQLite** — large blobs bloat the WAL and slow the hot path (ADR-002).

```sql
CREATE TABLE audio_cache (
  asset_id     BLOB NOT NULL PRIMARY KEY,
  rel_path     TEXT NOT NULL,
  bytes        INTEGER NOT NULL,
  sha256       BLOB NOT NULL,
  pinned       INTEGER NOT NULL DEFAULT 0,
  last_used_ms INTEGER NOT NULL,
  state        INTEGER NOT NULL     -- 0 ABSENT 1 DOWNLOADING 2 PRESENT 3 FAILED
) WITHOUT ROWID;
```

**Pinned (never evicted):** everything bundled (drill + first 300 words), plus every asset for a card due in the next 7 days.

**Prefetch triggers:**
- *Queue construction* — assets for the session's ~20 cards (~400 KB). Budget 2 s; runs concurrently with the first card render, off the critical path.
- *Session end, and on Wi-Fi + charging* — assets for cards due in the next 7 days. At 150 reviews/day × 7 ≈ 1,050 card-reviews ≈ ~500 distinct lexemes ≈ **~10 MB**, well inside NFR-8's clarified content budget.
- *First Wi-Fi after install* — the ~38 MB remainder, in ~50 chunked, resumable background transfers (iOS `URLSession` background configuration; Android `WorkManager` with a network constraint).

**Eviction:** LRU over unpinned assets, triggered at 80% of a **150 MB** cache budget, evicting down to 60%. Settings shows cache size and offers "remove downloaded audio", which never touches pinned assets.

**Integrity:** every asset is verified against `sha256` on write. A mismatch deletes and re-queues.

### NFR-12 — never log a review whose stimulus did not render

A `LISTEN` card whose audio is missing must **not** be presented and graded. A silent listening card produces a rating that is not a memory measurement, and that rating enters the review log permanently and corrupts the FSRS estimate for that card — the same failure mode pedagogy §6 identifies for a front-side sentence, arriving through a different door.

Rule: if a card's required stimulus is not `PRESENT` at presentation time, the card is **removed from the running queue and re-queued for the next session**; the session's remaining count adjusts; no review event is written. The `stimulus_ok` column on `review_log` (ADR-003) exists to catch any case that slips through, and any row with `stimulus_ok = 0` is excluded from optimiser training and from PRD §9.2's calibration metric.

### Licence provenance

`audio_asset`, `sentence` and `gloss` each carry `source` and `licence` (ADR-004 §1). This makes PRD R2's separation mechanical: the CC BY-SA share-alike export is `WHERE licence = 'CC-BY-SA-4.0'`, and proprietary sentences, audio and drill clips are provably not mixed into it. Legal review before v1 as the PRD requires, but the schema is what makes the answer checkable rather than argued.

## Consequences

**Good**
- First run works with no network, no account, and full audio for five weeks of study.
- 50 MB install, 45 MB one-time optional download, both inside budget.
- Catalogue updates are an atomic file swap that cannot corrupt user data.
- The share-alike boundary is enforced by a column, not by discipline.

**Bad / accepted**
- **The audio licence is a week-1 blocking dependency with a binary outcome and a 4–8 week lead time.** Nothing in this ADR mitigates that; it only makes the cost visible.
- The tone-drill recording is a studio job with its own lead time. See `overview.md` §8 for the cheaper version (3 talkers × 300 clips targeting the T2/T3 confusion that dominates the matrix, preserving the multi-talker property that makes the evidence apply).
- We accept an unlicensed-glyph-free, dictionary-free catalogue in v1 and will find out from catalogue hit rate whether that was right (PRD R3).
