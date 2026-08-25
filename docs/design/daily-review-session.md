# Design: The Daily Review Session (mobile, v1)

**Feature slug:** `daily-review-session`
**Owner:** `@sc-design`
**Status:** Design spec for build. Written against BA discovery, pedagogy positions, and PRD v1 as decided.
**Date:** 2026-08-25
**Inputs:** `docs/discovery/daily-review-session.md` · `docs/pedagogy/review-loop.md` · `docs/product/prd-v1.md` · `docs/product/backlog.md`

---

## 0. How to read this

- **[SPEC]** — build this. Not negotiable without coming back to me.
- **[RATIONALE]** — why, so you can argue with it rather than quietly diverge.
- **[FLAG]** — an open design question, an accessibility risk I could not close, or a place where I am inventing something the source documents did not decide. Every one of these is repeated in §11.

Two hard constraints from PRD v1 govern every screen below and are restated here so they cannot be lost in a handoff:

1. **The due load is never rendered as a card count.** Prospective work is shown as *estimated minutes* and a progress proportion. (PRD C1, C2; pedagogy §5.)
2. **The `RECOGNIZE` front is the word in isolation.** No pinyin, no sentence, no image, no measure word, no part of speech. The example sentence exists only on the back. (PRD D4; pedagogy §6.)

A third, which is mine and follows from the first two: **nothing on any screen may let the learner infer the raw due count** — not a progress bar with tick marks, not a "card 3 of 20" label, not a scroll indicator whose thumb size reveals queue length.

---

## 1. What this design has to do

The loop is the product. Mei opens the app one-handed on a moving train, works through five minutes of cards, and closes it. The interface's entire job is to get out of the way of a retrieval attempt, then record a two-way judgement, then do it again — about 150 times a day at steady state, forever.

That volume is the design constraint that dominates everything else:

- **Per-card interface cost compounds.** One extra tap is 150 extra taps a day. One extra 200 ms of animation is 30 seconds a day of watching.
- **Per-card decision cost compounds worse.** This is the whole argument for two buttons (pedagogy §3), and it applies equally to every other choice we might put in the loop. There are none in v1.
- **Chrome that is fine once is intolerable at 150×.** No confirmations, no toasts that need dismissing, no celebration that has to be tapped through.

Everything below is downstream of that.

---

## 2. End-to-end flow

### 2.1 Entry and state selection

```mermaid
flowchart TD
    APP["App open"] --> HAS{"Cards in local collection"}

    HAS -->|zero| S0["S0 First run<br/>routes to add-vocabulary"]
    HAS -->|one or more| OPEN{"Open session,<br/>same day_key,<br/>ungraded cards left"}

    OPEN -->|yes| RESUME["S1 Home<br/>CTA reads Continue"]
    OPEN -->|no| DUE{"Cards due now"}

    DUE -->|zero| S1B["S1b Nothing due<br/>next due time in local clock"]
    DUE -->|within session bound| S1A["S1 Home standard<br/>about N min"]
    DUE -->|over 2x 7-day median| S1C["S1c Home catch-up<br/>qualitative backlog line"]

    S1A --> LOOP["S2 Card loop"]
    S1C --> LOOP
    RESUME --> LOOP
    S1B -.->|tone drill due| DRILL["S6 Tone drill"]
    S1B -.->|new-word budget| ADD["Add vocabulary<br/>out of scope"]
    S0 --> ADD

    LOOP --> DONE["S7 Session complete"]
    DONE -->|explicit opt-in| LOOP
    DONE -->|leave| EXIT["Exit"]
```

**[SPEC] Entry is one tap from app open to the first card.** Tapping the home CTA presents card 1. There is no session-preview interstitial, no "you have work to do, ready?" confirmation, and no deck picker. (BA AC 1-1.)

**[SPEC] The catch-up message lives on home, above the CTA — never as an interstitial after the tap.** This is how PRD C2's "you're behind" copy coexists with BA AC 1-1. The learner reads it while deciding to tap, not after.

**[SPEC] There is no notification entry point in v1.** PRD §5.6 refuses guilt notifications and streaks; a "your reviews are ready" push is the same mechanism wearing a coat. Home is the sole entry. **[FLAG D-1]** — if `@sc-po` later wants a neutral, learner-scheduled reminder, it needs its own design; do not add one by default.

### 2.2 The card loop

```mermaid
stateDiagram-v2
    [*] --> Prompt

    Prompt --> Revealed: tap card or Show answer
    Prompt --> Interrupted: backgrounded or killed

    Revealed --> Committing: tap Again or Good
    Revealed --> Interrupted: backgrounded or killed

    Committing --> WriteFail: durable write rejected
    WriteFail --> Revealed: retry succeeds
    WriteFail --> [*]: learner exits - nothing recorded

    Committing --> Prompt: queue not drained
    Committing --> Drained: queue drained

    Prompt --> Revealed: undo - previous card returns revealed and ungraded

    Interrupted --> Prompt: resume in same day_key - a revealed card returns to Prompt
    Interrupted --> [*]: day_key ended - session abandoned

    Drained --> [*]: S7 Session complete
```

Undo is the edge from `Prompt` back to `Revealed`: the grade that produced the current card is compensated, and its card returns already revealed and ungraded. It is live from the moment a grade commits until the next grade commits — one level, per PRD OQ-11.

**[SPEC] A card leaves the queue only by being graded.** There is no skip, no "later", no swipe-away. (BA AC 2-5.) The only other exit is abandoning the session, which is done by leaving the app — not by a button.

**[SPEC] Reveal is one state change.** The answer and the grade control appear together in a single 180 ms transition. There is no intermediate "answer shown, buttons still coming" frame. (BA AC 2-2.)

**[SPEC] The prompt is not replaced on reveal.** The hanzi shifts up and down a step in the type scale; the answer expands beneath it. **[RATIONALE]** A card flip implies the front is gone. The learner needs the word on screen while they check their recall against the pinyin and gloss — that comparison *is* the review. A flip also costs a 3D transform we then have to strip for reduced-motion, leaving two visually unrelated experiences.

### 2.3 Off-happy-path states, enumerated

Every state the BA listed, plus three I am adding. Each row names the screen or treatment that realises it.

| # | Condition | Treatment | Source |
|---|---|---|---|
| **F1** | Zero cards in collection (first run) | **S0** — distinct screen, routes to add-vocabulary. Must not resemble F2. | BA AC 4-3 |
| **F2** | Zero due, collection non-empty | **S1b** — "Nothing due. Next review tomorrow, 09:00." No review-ahead button. Offers tone drill and/or add words. | BA AC 4-1; PRD C5 cuts review-ahead |
| **F3** | Due load over 2× the 7-day median completed | **S1c** — qualitative backlog line above the CTA; session bounded to catch-up size; ordering by descending retrievability so the first cards are wins. No count, no backlog bar. | PRD C2, C3, OQ-6 |
| **F4** | Interrupted, returns within the same `day_key` | Silent resume into the next ungraded card + a 2 s inline "Picking up where you left off" strip. No modal, no resume dialog. | BA US-6; PRD OQ-9 |
| **F5** | Interrupted, revealed but ungraded at the moment of interruption | That card returns **in its prompt state**, ungraded. The resume strip is the only explanation offered. | BA AC 6-2 |
| **F6** | Interrupted, returns after the `day_key` ends | Old session silently closed as abandoned. Fresh queue. The learner is told nothing — there is nothing they can act on. | BA AC 6-4; PRD OQ-9 |
| **F7** | Offline | **No state.** The session is identical. No banner, no badge, no degraded affordance. | BA US-7; PRD §5.10 |
| **F8** | Unsynced backlog over 7 days or over 5,000 events | A single quiet line on **S7** only: "Your progress hasn't backed up in a while." Never during the loop, never on a card. | BA AC 7-4 |
| **F9** | Mis-tapped grade | **Undo** — persistent header control, one level, live until the next grade. Not a timed toast. | PRD OQ-11 |
| **F10** | Durable write fails (disk full, quota) | **Blocking sheet.** The only hard-blocking error in the loop. The grade is not recorded and the learner is told so in those words. | BA §8.2 |
| **F11** | Third presentation of one card in a session | Inline chip on that card's reveal: "We'll come back to this tomorrow." Card is deferred. | PRD §6, unasked item |
| **F12** | Card hits the leech threshold (6 lapses) | Removed from the queue, parked. One plain line on **S7**: "A couple of words are giving you trouble — we'll come back to them properly soon." No auto-suspend, no shame. | PRD §4.5 |
| **F13** *(mine)* | A `LISTEN` card's audio is not in the local cache | The queue builder **excludes it** and backfills from `RECOGNIZE`. Nothing is surfaced during the loop. If over 20% of the session's intended `LISTEN` cards were excluded, one line on S7: "Some listening cards will come back when you're online." | **[FLAG D-2]** |
| **F14** *(mine)* | Learner cannot use audio (deaf/HoH, or a stated preference) | Setting: **Skip listening cards.** Suspends all `LISTEN` cards, preserving FSRS state, and removes the tone drill from home. Never blocks session completion. | **[FLAG D-3]** — see §10.6 |
| **F15** *(mine)* | Cold start slower than the CTA tap | CTA is live from first paint; the card frame renders with a shimmer for up to 600 ms. Never a blocking full-screen loader. | NFR-1 |

---

## 3. Design tokens

Tokens first, components second. Nothing below hard-codes a value a token should own.

### 3.1 Spacing — 4 pt base

| Token | pt | Used for |
|---|---|---|
| `sp-1` | 4 | Icon-to-label, chip padding |
| `sp-2` | 8 | Gap between grade buttons; tight vertical rhythm |
| `sp-3` | 12 | Intra-block vertical rhythm |
| `sp-4` | 16 | Screen horizontal gutter; button internal padding |
| `sp-5` | 24 | Between answer-block sections |
| `sp-6` | 32 | Above the grade bar; card top inset |
| `sp-7` | 48 | Around the isolated hanzi prompt |
| `sp-8` | 64 | Empty-state vertical breathing |

`--gutter: sp-4`. Content width = screen width − 2×`sp-4`. Design and test at 375 pt (iPhone SE/13 mini) and 430 pt (Pro Max); 375 is the binding case.

### 3.2 Type — two scales, deliberately separate

The UI/Latin scale and the hanzi scale are **not** the same ramp. This is the single most common failure in Chinese-app typography: a size chosen for English is picked up by hanzi and the stroke detail collapses. (Charter, CJK duties.)

**UI / Latin scale** — base 17 pt, unitless line-height where the run is guaranteed Latin-only.

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `ui-caption` | 13 / 18 | 500 | Chips, badges, tone numbers |
| `ui-footnote` | 15 / 20 | 400 | Secondary labels, sentence gloss |
| `ui-body` | 17 / 24 | 400 | Gloss, body copy |
| `ui-body-em` | 17 / 24 | 600 | Grade button labels |
| `ui-title-s` | 20 / 26 | 600 | Section headers |
| `ui-title-m` | 24 / 30 | 600 | S7 headline |
| `ui-title-l` | 34 / 40 | 700 | S1 CTA numeral, empty-state headline |

**Hanzi scale** — separate ramp, larger, with generous leading. Line-height is expressed as a ratio but **must be resolved to absolute pt at layout time** (see §4.4).

| Token | Size / line-height | Ratio | Use |
|---|---|---|---|
| `hz-inline` | 22 / 32 | 1.45 | Hanzi inside a Latin run; list rows; chips |
| `hz-sentence` | 28 / 46 | 1.64 | Example sentence on the back |
| `hz-answer` | 40 / 60 | 1.50 | Hanzi shown as an answer (LISTEN back) |
| `hz-prompt-s` | 52 / 76 | 1.46 | Prompt, long words |
| `hz-prompt-m` | 64 / 92 | 1.44 | Prompt, 3–4 chars |
| `hz-prompt-l` | 80 / 112 | 1.40 | Prompt, 2 chars |
| `hz-prompt-xl` | 96 / 130 | 1.35 | Prompt, 1 char |

**[SPEC] Absolute minimum hanzi size is 22 pt at 100% dynamic type. Anywhere. No exceptions** — not in a dense list row, not in a chip, not in a footnote, not in a disabled state. Latin may go to 13 pt; hanzi may not. **[RATIONALE]** 嚷 has 20 strokes in the space a `t` occupies. At 15 pt on a 3× display the interior of 龘-class glyphs becomes a grey smudge, and the learner starts guessing from silhouette — which is a different, useless skill that the SRS will then happily schedule and reinforce.

**[SPEC] Prompt sizing is a deterministic fitting rule, not a fixed size.** Pick the **largest** step in {`hz-prompt-xl`, `hz-prompt-l`, `hz-prompt-m`, `hz-prompt-s`} at which the whole word fits on one line inside `content_width − 2×sp-5`. If it still does not fit at `hz-prompt-s` (words over ~6 characters), drop to `hz-answer` (40 pt) and allow wrapping. **The prompt never truncates and never ellipsizes.** (NFR-5.)

**Pinyin scale** — its own steps, because pinyin is Latin-with-stacked-diacritics and behaves like neither ramp.

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `py-s` | 15 / 24 | **500** | Pinyin in a dense context |
| `py-m` | 19 / 30 | 400 | Pinyin under a gloss |
| `py-l` | 24 / 38 | 400 | Pinyin paired directly under a hanzi answer |

**[SPEC] `py-s` steps to weight 500.** At 15 pt regular, a macron over `ǖ` is a sub-pixel hairline and the tone — the thing we have staked the product on grading honestly — becomes invisible. Medium weight is the cheapest fix.

**Dynamic type.** All three scales scale with the OS setting to **200%** (NFR-5). The prompt fitting rule re-runs at the scaled size. The card body becomes a scroll container; the grade bar stays pinned outside it and never scrolls away.

### 3.3 Colour — semantic roles only

No component references a hex value. Ratios below are measured, not estimated, against the surface each role sits on. All text meets **WCAG AA 4.5:1**, and we hold 4.5:1 for large text too rather than taking the 3:1 allowance.

**Light**

| Role | Value | Measured contrast |
|---|---|---|
| `surface` | `#FFFFFF` | — |
| `surface-sunken` | `#F5F4F1` | — |
| `surface-raised` | `#FFFFFF` + `elev-1` | — |
| `ink-primary` | `#17171A` | **17.89** on surface |
| `ink-secondary` | `#5A5A63` | **6.82** |
| `ink-tertiary` | `#6E6E78` | **5.04** |
| `hairline` | `#E3E1DC` | 1.31 — decorative divider only, see below |
| `accent` | `#0E6F63` | **6.05** |
| `ink-on-accent` | `#FFFFFF` | **6.05** on accent |
| `again-ink` | `#8E3A24` | **7.55** on surface, **6.80** on `again-fill-subtle` |
| `again-border` | `#A4442A` | **6.11** (non-text, needs 3.0) |
| `again-fill-subtle` | `#FBF1ED` | — |
| `warn-ink` | `#8A5A00` | **5.93** |
| `focus-ring` | `#1D5FD6` | **5.74** (non-text, needs 3.0) |

**Dark**

| Role | Value | Measured contrast (on `surface-raised`) |
|---|---|---|
| `surface` | `#121316` | — |
| `surface-sunken` | `#0C0D0F` | — |
| `surface-raised` | `#1C1E22` | — |
| `ink-primary` | `#F2F1EE` | **14.78** (16.45 on `surface`) |
| `ink-secondary` | `#A9A8B0` | **7.09** |
| `ink-tertiary` | `#8E8D96` | **5.09** |
| `hairline` | `#2C2F35` | decorative only |
| `accent` | `#4FD1BE` | **8.90** |
| `ink-on-accent` | `#06231F` | **8.83** on accent |
| `again-ink` | `#E58F72` | **6.76** |
| `again-border` | `#C4674A` | **4.28** (non-text, needs 3.0) |
| `again-fill-subtle` | `#241B18` | — |
| `focus-ring` | `#7FA8FF` | **7.11** |

**[SPEC] `hairline` is decorative and carries no meaning.** It separates sections that are already separated by whitespace; removing it loses nothing. It is therefore exempt from 1.4.11, and it must never be used as the sole boundary of an interactive element. Where a boundary *is* load-bearing — the `Again` button's border, the focus ring — the token used meets 3:1 with margin, per the tables above.

**[SPEC] The progress bar's meaningful contrast is fill-against-track, not track-against-surface.** `accent` on `hairline` = **4.63** light, **7.15** dark. Both clear 3:1.

**[SPEC] Pinyin is never set in `ink-tertiary`.** Minimum `ink-secondary`. Tone diacritics are the first thing to disappear at low contrast.

**[SPEC] No tone colour-coding in v1.** Not on cards, not in the drill. **[RATIONALE]** Tone-coloured pinyin (Pleco/Hanping style) is popular and it is a colour-only encoding of the single most important piece of information in the product — it fails for 8% of male learners outright, and it lets everyone else read tone off the hue instead of the diacritic, which is precisely the fossilisation pedagogy §4 is trying to prevent. Tone is carried by the diacritic on cards, and by diacritic + numeral + pitch-contour glyph in the drill. **[FLAG D-4]** — this is a deliberate omission of something users will ask for; `@sc-pedagogy` should confirm.

**[SPEC] `again` is not red and `good` is not green.** Red/green is the worst possible pair for deuteranopia, and it moralises the grade — "Again" is a normal, expected, ~10%-of-the-time outcome at desired retention 0.90, not a failure to be punished with a red button 15 times a day.

### 3.4 Elevation

| Token | Light | Dark |
|---|---|---|
| `elev-0` | none | none |
| `elev-1` (card) | `0 1 2 rgba(0,0,0,.06)`, `0 2 8 rgba(0,0,0,.05)` | `surface-raised` + `1px hairline` |
| `elev-2` (sheet) | `0 -2 24 rgba(0,0,0,.12)` | `surface-raised` + `1px hairline` |

### 3.5 Motion

| Token | Value |
|---|---|
| `dur-fast` | 120 ms |
| `dur-base` | 180 ms |
| `dur-slow` | 260 ms |
| `ease-standard` | `cubic-bezier(.2, 0, 0, 1)` |
| `ease-enter` | `cubic-bezier(0, 0, .2, 1)` |
| `ease-exit` | `cubic-bezier(.4, 0, 1, 1)` |

**Named transitions**

| Transition | Spec |
|---|---|
| **Reveal** | `dur-base` / `ease-standard`. Hanzi translates up and interpolates down one type step; answer block fades + rises 12 pt; grade bar translates up from the bottom edge. All three on the same curve, same duration, no stagger. |
| **Advance** | Outgoing card: 8 pt up + fade, `dur-fast` / `ease-exit`. Incoming: 12 pt up + fade, 160 ms / `ease-enter`, starting 60 ms into the exit. |
| **Undo** | Advance played in reverse; the reinstated card arrives already revealed. |
| **Progress** | Width interpolation, `dur-slow` / `ease-standard`. |

**[SPEC] Animation must never gate the next card's readiness.** NFR-2 requires grade → next card presented at p95 < 150 ms. "Presented" means: the durable write has committed, the incoming card's content is final, and its first frame is painted — all within 150 ms of the tap. The Advance transition then plays *on top* of an already-live card. The incoming card accepts touches from its first frame. **[SPEC]** A touch whose *touch-down* occurred before the grade bar finished entering is discarded by the grade bar — this, not a blanket lockout, is how we prevent the reveal tap from bleeding into a grade.

**Reduced motion** (`prefers-reduced-motion` / `isReduceMotionEnabled`): every translate and scale is replaced by a 100 ms opacity cross-fade. Progress bar snaps. The drill's correct-answer pulse becomes a static fill. Nothing is removed — only the movement.

---

## 4. CJK typography rules

These are build rules, not suggestions. Every one of them has broken a shipped product somewhere.

### 4.1 Font stacks

```
--font-hanzi-sc:
    "Noto Sans CJK SC", "Source Han Sans SC", "PingFang SC",
    "Hiragino Sans GB", "Heiti SC", "Microsoft YaHei",
    "Noto Sans SC", "HanaMinB-ShengCi", sans-serif;

--font-hanzi-tc:
    "Noto Sans CJK TC", "Source Han Sans TC", "PingFang TC",
    "Hiragino Sans CNS", "Heiti TC", "Microsoft JhengHei",
    "Noto Sans TC", "HanaMinB-ShengCi", sans-serif;

--font-pinyin:
    "Noto Sans", "Source Sans 3", "SF Pro Text", "Inter",
    "Helvetica Neue", sans-serif;

--font-ui:
    "SF Pro Text", "Roboto", "Inter", system-ui, sans-serif;
```

**[SPEC] Never render hanzi in `--font-ui`.** A Latin-first face either lacks the glyph and falls back unpredictably per-platform, or supplies a low-quality bundled CJK subset. Both produce inconsistent stroke weight between adjacent characters, which reads as a rendering bug and is worse than either face alone.

**[SPEC] Every hanzi run carries an explicit `lang` attribute — `zh-Hans` or `zh-Hant` — set per element from the word's own field, never from a global app setting.** Simplified/traditional is per-word in the schema (PRD §4.5), so it must be per-element in the view. **[RATIONALE]** Han unification means 直, 骨, 房, 令, 化 have visibly different correct glyph forms in SC, TC and JP. Without the language tag the font picks one arbitrarily and a learner studying 骨 sees the Japanese form. This is invisible to a non-Chinese-reading QA engineer and instantly wrong to the user.

**[SPEC] Extension-B coverage is verified at build time, not hoped for.** `Noto Sans CJK SC` and `PingFang SC` do not fully cover CJK Ext-B (U+20000–U+2A6DF) and neither does any stock mobile system font. Bundle a subsetted open-licence terminal fallback (`HanaMinB-ShengCi`, built from HanaMinB and cut to the codepoints the catalogue actually uses) and register it last in both hanzi stacks. **The catalogue build must fail** if any word contains a codepoint not covered by the resolved stack. (NFR-6.)

**[SPEC] Pinyin is set in `--font-pinyin`, not in the CJK face's Latin.** The Latin companion in some CJK faces is metrically wide and diacritically incomplete. A dedicated stack whose first entry is verified against §4.2 is cheaper than debugging a per-platform fallback.

### 4.2 Tone-mark safety

**[SPEC] Store and render pinyin as NFC-normalised precomposed codepoints wherever one exists.** Do not emit base-letter-plus-combining-mark sequences; renderer positioning of a stacked combining macron over a combining diaeresis is unreliable and clips at tight leading on every platform I have tested.

The ü family is the one that breaks naive setups and must be verified explicitly:

| Glyph | Codepoint | Name |
|---|---|---|
| `ǖ` | U+01D6 | u with diaeresis and macron (tone 1) |
| `ǘ` | U+01D8 | u with diaeresis and acute (tone 2) |
| `ǚ` | U+01DA | u with diaeresis and caron (tone 3) |
| `ǜ` | U+01DC | u with diaeresis and grave (tone 4) |
| `Ǖ Ǘ Ǚ Ǜ` | U+01D5, 01D7, 01D9, 01DB | uppercase forms |

**[SPEC] The following have no precomposed form and must be rendered as combining sequences — these are the real clipping risk:**

- `ê̄ ế ê̌ ề` (the 欸 / 誒 syllable) — `ê` + combining tone mark.
- `m̄ ḿ m̀` (呣, 呒) — only `ḿ` (U+1E3F) is precomposed.
- `ń ň ǹ` (嗯, 唔) — `ń` U+0144 and `ň` U+0148 precomposed; `ǹ` U+01F9 precomposed.

For these, **line-height on the containing block must be ≥ 1.6× and the block must have no fixed height and no `overflow: hidden`.** A combining macron over a circumflex is two diacritic stack levels and will be sheared off by a tight, clipped line box.

**[SPEC] Never apply to a pinyin run:** `text-transform: uppercase` or `capitalize` (destroys or relocates the diacritic), `font-variant: small-caps`, letter-spacing, or auto-hyphenation. **[SPEC]** Pinyin syllables within a polysyllabic word are separated by a hair space or a normal space per standard orthography, never by a hyphen, and a word never breaks across lines mid-word.

**[SPEC] Required render-validation string.** QA renders this at `py-s`, `py-m`, `py-l`, `hz-inline`, `hz-sentence` and `hz-prompt-xl` on every target OS × system-font-size combination, with a screenshot-diff gate in CI:

```
nǚ lǜ lǘ nǘ ǖ ǘ ǚ ǜ  Ǖ Ǘ Ǚ Ǜ  ê̄ ế ê̌ ề  m̄ ḿ m̀  ń ň ǹ
zhōng cháng zhǎng jiào xíng háng chòng
的 一 是 不 了 龘 鱻 嚷 𠀀 𡿨 𣎴
繁體 简体 骨 直 房 令 化
```

The last line is the SC/TC glyph-variant check from §4.1 and must be rendered twice — once tagged `zh-Hans`, once `zh-Hant` — with a visible difference.

### 4.3 Bilingual layout

Chinese is roughly a third the length of its English gloss. A layout tuned to one is broken by the other.

**[SPEC] Never place hanzi and its English gloss in two side-by-side columns of comparable width.** The Chinese column sits in a lake of whitespace, the English column wraps to four lines, and the pairing reads as a table alignment bug. Bilingual content is always a **full-width vertical stack**: Chinese block, then Latin block, each taking the full content width.

**[SPEC] Design for the longer string.** Every bilingual layout is validated against **both** extremes simultaneously in the same screenshot set:

- shortest realistic Chinese: a 1-character word (`书`) with a 2-word gloss;
- longest realistic English: a 3-sense gloss totalling ~96 characters, e.g. *"to be in charge of; to take responsibility for; (of an official) to preside over a department"*, at 200% dynamic type.

**[SPEC] Gloss overflow is handled by sense-count, never by string truncation.** Show at most **3 senses**, each on its own numbered line. If there are more, append a tappable `+2 more` at `ui-footnote`/`ink-secondary` that expands in place. **A single sense is never truncated mid-string and never ellipsised** — a half-gloss is a wrong gloss.

**[SPEC] No fixed heights anywhere in the answer block.** It is a scroll container. The grade bar is a sibling, pinned, outside the scroll.

**[SPEC] UI chrome must survive +40% string length** (NFR-7, localisable chrome). Grade button labels, CTA labels and empty-state headlines are validated in German and French. Nothing in the chrome is a fixed-width pill sized to its English label.

### 4.4 Mixed-script line boxes

**[SPEC] Any block that *can* contain hanzi gets its `line-height` resolved to an absolute pt value derived from the hanzi metric, not a unitless multiplier.** **[RATIONALE]** A unitless line-height produces a taller line box on lines containing a hanzi run than on pure-Latin lines in the same paragraph. In a gloss like *"the 量词 for flat objects"*, line 1 is 32 pt tall and line 2 is 24 pt, and the paragraph visibly jitters. Resolve once, apply to every line.

**[SPEC] Punctuation inside a `zh` run is full-width** — `，。？！：；、「」《》` — never the ASCII equivalents. Mixing them produces inconsistent optical spacing that Chinese readers see immediately.

**[SPEC] Apply CJK line-breaking rules (禁则处理) to sentences:** no line may begin with `。，、？！」》` or end with `「《`. Sentences break freely between characters otherwise. **The target word inside an example sentence must not be split across lines** — bind it as a single unbreakable run.

**[SPEC] Never apply Latin tracking or letter-spacing to a hanzi run.** Hanzi are set on a fixed em grid; adding tracking destroys the grid and makes a two-character word read as two unrelated characters.

---

## 5. Screen specs

Shared chrome across all card screens is specified once in §5.3.

### S1 — Home / session start

**Purpose.** Get the learner into the loop in one tap, and tell them how long it will take — in minutes, never in cards.

**Layout** (top to bottom, `sp-4` gutter):

1. **Header.** App wordmark at `ui-title-s`/`ink-secondary`, left. Settings glyph, right, 44×44.
2. **Load statement.** The only prospective quantity on the screen.
   - Standard: `ui-title-l` numeral + `ui-body` unit — **"about 5 min"** — over `ui-footnote`/`ink-secondary` "of reviews today".
   - Catch-up (F3): the numeral stays, and above it sits a `ui-body`/`ink-primary` line: **"You're behind. About 12 minutes a day for a week clears this."** No count, no bar, no "1,400".
   - Resume (F4): reads **"about 3 min left"**.
3. **Primary CTA.** Full-width, 56 pt tall, `accent` fill, `ink-on-accent`, `ui-body-em`, radius 14. Label: **Review** / **Continue** (resume) / **Start catching up** (F3).
4. **Tone drill card** (only when a drill is scheduled). Secondary surface, `surface-sunken`, 72 pt tall, label "Tone practice" + `ui-footnote` "about 2 min". Tappable, 44 pt minimum.
5. **Add words row.** Tertiary, text-button weight. Hidden when the throttle has set today's new-word budget to zero (pedagogy §5) — **[SPEC]** hidden, not disabled-with-explanation; a disabled control the learner cannot fix is worse than an absent one.

**States**

| State | Treatment |
|---|---|
| Loading (cold start) | CTA is **enabled and tappable from first paint**. The minutes label renders the previous session's estimate as a placeholder at `ink-tertiary`, in a reserved-width container, and is replaced without layout shift. Never a blocking loader. (NFR-1, F15.) |
| Standard | As above. |
| Catch-up (F3) | Backlog line above the numeral. |
| Resume (F4) | CTA reads "Continue". |
| Nothing due (**S1b**) | Load statement replaced by `ui-title-m` **"Nothing due"** + `ui-body`/`ink-secondary` **"Next review tomorrow at 09:00"** (learner's local clock, frozen timezone per BA R4). Primary CTA is **removed entirely** — not disabled. Tone drill and Add words promote to primary weight. **No review-ahead action** (PRD C5). |
| First run (**S0**) | Entirely different composition: `ui-title-m` **"Let's get some words in"**, one line of `ui-body` explaining that Sheng Ci builds the cards, and a single full-width `accent` CTA **"Add your first words"**. Must not be mistakable for S1b — different headline, different illustration slot, no "next review" line, no drill row. (BA AC 4-3.) |
| Backup warning (F8) | Not shown here. S7 only. |

**The minutes estimate — computation and display**

```
expected_seconds(card) = learner's trailing-20 median latency for that card_type
                         (fallback: RECOGNIZE 5.0 s, LISTEN 7.0 s)
                       + 1.5 s inter-card overhead

est_seconds = sum over the queued cards
est_minutes = round est_seconds/60 to the nearest bucket in {1,2,3,5,8,12,15,20}
              values above 20 display as "20+ min" and only ever occur in catch-up
```

**[SPEC] The bucketing is not cosmetic.** A precise "7 minutes" invites the learner to compute cards-per-minute and reverse the count out of it. Coarse buckets make the number a commitment, not a measurement.

### S2 — RECOGNIZE card, prompt state

**Purpose.** Present the word in isolation and elicit a genuine retrieval attempt. Nothing else may be on this screen.

**Layout**

```
┌──────────────────────────────────────┐
│ [Undo 44×44]  ▓▓▓▓▓▓░░░░░░░░  [Exit] │  ← S-chrome, §5.3
├──────────────────────────────────────┤
│                                      │
│                                      │
│                sp-7                  │
│                                      │
│               学 习                   │  ← hz-prompt-l, ink-primary
│                                      │     lang="zh-Hans", centred
│                sp-7                  │     optically centred in the
│                                      │     region ABOVE the grade bar
│                                      │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │          Show answer             │ │  ← 56 pt, accent, ui-body-em
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

**[SPEC] The following are absent from this screen. Not hidden, not collapsed — absent:** pinyin, the example sentence, the gloss, the measure word, part of speech, HSK level, frequency rank, the audio button, an image, a mnemonic, a hint control, a stroke-order affordance, and a "card 3 of 20" label. (PRD D4; pedagogy §6; PRD C1.)

**[SPEC] The card type is signalled, quietly.** A `ui-caption`/`ink-tertiary` chip at the top of the content region reading **认** + "Recognise". **[RATIONALE]** Interleaving is ON (PRD §4.5), so the learner's task switches unpredictably between recognition and listening. Without a cue they spend the first 300 ms of each card working out what is being asked. The chip is the cheap fix; the expensive-but-better fix is that the two card types have structurally unmistakable layouts (a wall of hanzi vs. a single dominant play button), which they do.

**[SPEC] Optical centring, not geometric.** The prompt is centred in the region between the chrome and the grade bar, then nudged up by 4% of that region's height. Geometric centre reads as low.

**Interaction**

- **Reveal:** tap anywhere in the content region (the whole area is the target, not just the hanzi), or the **Show answer** button, or Space / switch-select.
- `elapsed_ms` (BA AC 2-6) starts at the **first frame of the Reveal transition**, not at the touch-down. This is the definition engineering must implement; the reveal tap itself is not part of the learner's grading latency.
- **Exit** (top-right) leaves the session. No confirmation — the session is durably resumable and asking costs a decision. Graded cards stay graded.

**States:** default · loading-shimmer (F15, ≤600 ms, a single rounded rect at the prompt's fitted size) · deferred-chip (F11, appears on reveal, not here).

### S3 — RECOGNIZE card, revealed state

**Layout** — the prompt persists at the top, shrunk; the answer expands beneath it.

```
┌──────────────────────────────────────┐
│ [Undo]        ▓▓▓▓▓▓▓░░░░░░░  [Exit] │
├──────────────────────────────────────┤
│  认 Recognise                         │  ui-caption / ink-tertiary
│                                      │
│              学 习                    │  hz-answer 40/60, ink-primary
│             xuéxí                    │  py-l 24/38, ink-secondary
│            ( ▶ audio )               │  56×56, centred, sp-3 below
│  ─────────── hairline ─────────────  │  sp-5 above and below
│                                      │
│  1. to study; to learn               │  ui-body, ink-primary
│  2. learning; study (n.)             │  ui-body, ink-primary
│                                      │
│  ┌─────────┐                         │
│  │ 量词 · 门 │                        │  measure-word chip, nouns only
│  └─────────┘                         │  hz-inline 22 pt inside the chip
│                                      │
│  ─────────── hairline ─────────────  │
│                                      │
│  我每天学习中文。                       │  hz-sentence 28/46, lang=zh-Hans
│  I study Chinese every day.          │  ui-footnote, ink-secondary
│                              ( ▶ )   │  sentence audio, 44×44, right
│                                      │
│              ↕ scrolls               │
├──────────────────────────────────────┤
│ ┌────────────┐  ┌──────────────────┐ │
│ │   Again    │  │       Good       │ │  ← §S5, pinned, outside scroll
│ └────────────┘  └──────────────────┘ │
└──────────────────────────────────────┘
```

**[SPEC] Content order is fixed** and is a pedagogy ordering, not an aesthetic one: **form → sound → meaning → usage**. Hanzi, pinyin and audio sit together above a hairline as "the answer"; gloss, measure word and sentence sit below it as "the context". The learner checks their recall against the top block; the bottom block is optional reading. This is why the top block never scrolls out of view before the gloss does.

**[SPEC] The gloss is `ink-primary`, not `ink-secondary`.** It is the answer, not a caption.

**[SPEC] The measure-word chip appears only for nouns and is never omitted for a noun that has one.** (Pedagogy §6 — measure words are unguessable.) It contains hanzi at `hz-inline`, so its height is driven by the hanzi metric per §4.4.

**[SPEC] Audio does not autoplay on a RECOGNIZE reveal.** One-handed on a train, at 150 cards a day, unsolicited audio is hostile. The button is a 56 pt target and stays put across cards so it becomes muscle memory.

**Scroll behaviour.** At 100% dynamic type and a 2-sense gloss the whole block fits on a 375×812 screen without scrolling — **this is the design target and QA should assert it.** At 200%, or with 3 senses, it scrolls. A 16 pt bottom fade under the pinned grade bar signals scrollability; the fade is the only affordance (no scrollbar — a scrollbar thumb leaks content length, and by extension nothing about the queue, but it is visual noise at this frequency).

**States:** revealed-default · scrolled · deferred (F11 chip: `ui-caption` on `again-fill-subtle`, "We'll come back to this tomorrow", placed directly under the card-type chip) · undo-reinstated (identical, arrived via the reverse transition, grade buttons live).

### S4 — LISTEN card

**Purpose.** Force tone and segment perception with no visual bailout. (Pedagogy §2, §4, §6.)

**Prompt state**

```
┌──────────────────────────────────────┐
│ [Undo]        ▓▓▓▓▓░░░░░░░░░  [Exit] │
├──────────────────────────────────────┤
│  听 Listen                            │  ui-caption / ink-tertiary
│                                      │
│                                      │
│              ╭────────╮              │
│              │   ▶    │              │  96×96 circular, accent fill
│              ╰────────╯              │  the dominant object on screen
│                                      │
│           Tap to replay              │  ui-footnote, ink-secondary
│                                      │
│              ● ● ○                   │  play-count dots, ink-tertiary
│                                      │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │          Show answer             │ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

**[SPEC] The prompt screen contains no text of the target — no hanzi, no pinyin, no gloss, no character count, no syllable count.** The play-count dots show *replays used*, not word length.

**[SPEC] Audio autoplays once on card entry**, then is replayed on demand. **[RATIONALE]** The card has exactly one piece of content; making the learner tap to hear it is a wasted tap 150 times a day. Replays are unlimited and counted (logged as `replays`), not capped — capping would make the card a test of attention rather than of perception.

**[SPEC] Muted-device handling.** If the OS reports the device is muted or output is unavailable, render a persistent `warn-ink` inline line — "Your phone is muted" with a headphone glyph — and **do not** override the silent switch. Silently playing nothing is the failure mode that makes a learner grade "Again" on a card they would have known. If the learner grades a LISTEN card while muted, the review event carries `audio_unheard = true` so it can be excluded from calibration. **[FLAG D-5]** — `@sc-tech-lead` to confirm this is detectable on both platforms.

**[SPEC] Content progression is invisible.** Pedagogy §6: word-alone audio for the first ~3 reviews, then audio-in-sentence. The learner is not told which they are getting; the interface is identical.

**Revealed state** — same skeleton as S3, different content order (**sound → form → meaning**):

1. Card-type chip.
2. Hanzi at `hz-answer` 40/60, `lang` per word.
3. Pinyin at `py-l`.
4. Replay button, 56×56 (steps down from 96 — it is no longer the dominant object).
5. Hairline.
6. Gloss, same rules as S3.
7. Sentence transcript (hanzi at `hz-sentence` + Latin gloss at `ui-footnote`) when the played clip was in-sentence; absent otherwise.
8. Pinned grade bar.

**States:** prompt (playing / idle / muted) · revealed · audio-load-failure — **[SPEC]** if playback fails at runtime despite a cached file, the card is silently removed from the session and the next card is presented, with no grade written. A LISTEN card that cannot be heard must never be graded. (F13.)

### S5 — The grade control

The single most-used component in the product. Specified as a component, used identically on S3 and S4.

**Layout**

- Bottom-pinned bar, outside the scroll container. Padding: `sp-4` horizontal, `sp-3` top, `sp-4` + safe-area-inset bottom.
- Two buttons in a row, **`sp-2` (8 pt) gap**, each 50% of the remaining width, **56 pt tall**, radius 14.
- At 375 pt: each button is 171×56. Comfortably over the 44×44 minimum in both axes.

**Visual treatment**

| | Again | Good |
|---|---|---|
| Fill | `again-fill-subtle` | `accent` |
| Border | 1.5 pt `again-border` | none |
| Label | `again-ink`, `ui-body-em` | `ink-on-accent`, `ui-body-em` |
| Position | left | right |
| Pressed | fill darkens 6%, scale 0.98, `dur-fast` | same |
| Haptic | selection-light | selection-light |

**[SPEC] The two buttons are equal in size and equal in visual weight.** Only fill style and position differ. **[RATIONALE]** Linge's cheating problem (PRD §1.2c) is real: a self-graded system that makes one button more attractive gets dishonest grades, and a dishonest grade corrupts every downstream FSRS estimate. `Good` is filled because it is the primary *flow-continuing* action, not because it is the good outcome — and `accent` is the neutral brand colour, not a reward green.

**[SPEC] Order is Again-left, Good-right, mirrored by a left-handed setting.** **[RATIONALE]** At desired retention 0.90 roughly nine taps in ten are `Good`; it belongs under the resting right thumb. `Again` requires a small deliberate reach across, which biases mis-taps *away* from the destructive direction — a spurious `Again` injects a false lapse into the review log, which pedagogy §7 calls the product's most valuable asset. This is a bias in mis-tap direction only; it is not a bias in prominence.

**[SPEC] Before reveal the grade buttons do not exist.** The same 56 pt slot holds the full-width **Show answer** button. There is no disabled-grade-buttons state — a greyed pair of buttons under an unrevealed card is an invitation to guess-and-grade.

**[SPEC] No swipe-to-grade in v1.** **[RATIONALE]** Considered and rejected: a card may only leave the queue via a grade (BA AC 2-5), so an accidental swipe writes an immutable, wrong review event; and the revealed card is a vertical scroll container, so a swipe gesture competes with reading the example sentence. Undo mitigates but does not justify it. Revisit in v1.1 with real mis-tap telemetry.

**[SPEC] Advanced 4-button variant, off by default** (pedagogy §3; PRD §4.5). One row of four, 56 pt tall, `ui-footnote` labels: Again · Hard · Good · Easy. At 375 pt each is 84×56 — over the 44 pt minimum. Treatments: Again as above; Hard and Good tonal `accent`; Easy filled `accent`. Never surfaced without an explicit settings opt-in, and never suggested in the loop.

**Undo affordance**

**[SPEC] Undo is a persistent control in the card chrome, top-left, 44×44, not a timed toast.** It is enabled from the moment a grade commits until the next grade commits (one level, PRD OQ-11). Disabled state: `ink-tertiary` glyph at 38% opacity, still 44×44, still focusable, with an accessible label explaining why.

**[RATIONALE]** A timed undo toast is the wrong pattern here for three reasons: it appears in the bottom region where the learner's thumb is already moving toward the *next* card's grade buttons, so it invites a second mis-tap; it imposes a countdown on a learner who is mid-thought; and at 150 cards a day a toast that animates in and out after every grade is visual noise measured in minutes per week.

**Undo behaviour.** Tap → no confirmation → the previous card returns via the reversed Advance transition, **already revealed and ungraded**, grade buttons live. A `review_undo` event referencing the original `review_id` is written; the card must be re-graded before the session can continue. Screen readers announce "Undone. *[word]*, ungraded."

### S6 — Tone perception drill

Ships in v1 ahead of the `PRODUCE` grader (PRD D2). It is a separate surface with its own schedule, entered from S1 or S1b, never injected into a review session.

**Purpose.** Multi-talker minimal-pair 4AFC identification with immediate corrective feedback (pedagogy §4; Wang et al. 1999).

**Layout**

```
┌──────────────────────────────────────┐
│ [Exit]     ● ● ● ● ○ ○ ○ ○ ○ ○ ○ ○   │  12 item dots, no timer
├──────────────────────────────────────┤
│                                      │
│              ╭────────╮              │
│              │   ▶    │              │  72×72, accent
│              ╰────────╯              │
│               Replay                 │  ui-footnote
│                                      │
│   ┌──────────────┬──────────────┐    │
│   │   mā    ˉ  ① │   má    ˊ  ② │    │  2×2, each ≥ 80 pt tall
│   ├──────────────┼──────────────┤    │  py-l diacritic + contour
│   │   mǎ    ˇ  ③ │   mà    ˋ  ④ │    │  glyph + tone numeral
│   └──────────────┴──────────────┘    │
│                                      │
└──────────────────────────────────────┘
```

**[SPEC] Each option carries three redundant encodings of the tone: the diacritic, a 5-level pitch-contour glyph, and the tone numeral.** Not colour (§3.3). **[RATIONALE]** The diacritic alone is a hairline at any size a 2×2 grid allows; the numeral alone is the explicit tone knowledge that pedagogy §4 shows accounts for only a third of real errors; the contour glyph is the one that maps to what the learner just heard.

**[SPEC] No hanzi on this screen.** The drill tests perception of a syllable, not vocabulary. Adding the character turns it into a lexical card and confounds the §9.3 metric.

**[SPEC] Talker identity is never surfaced.** Novel-talker generalisation is the headline claim (PRD §9.3) and telling the learner "this is a new voice" invites them to discount a miss.

**Interaction and feedback**

| Outcome | Treatment |
|---|---|
| **Correct** | Tile fills `accent` for 400 ms, light haptic, auto-advance at 600 ms. No copy, no "Correct!" — at 12 items that is 12 interruptions. |
| **Wrong** | **No auto-advance.** Chosen tile takes a 1.5 pt `again-border` outline; correct tile takes a 2 pt `accent` outline and a `ui-caption` "correct" label. Copy at `ui-body`: **"That was tone 2. You picked tone 3."** A **Hear both** button plays chosen-then-correct with a 400 ms gap, labelling each as it plays. Then an explicit **Continue** button, 56 pt. |
| **Muted device** | Same treatment as S4; the drill cannot start while muted. |

**[SPEC] The copy never scolds and never scores mid-drill.** No running accuracy, no streak, no "3 wrong in a row".

**Drill completion.** Same visual family as S7. **[SPEC] No accuracy percentage in v1.** Show which contrast was worked (e.g. "Tone 2 vs Tone 3") and that it is scheduled again. **[RATIONALE]** Perception accuracy starts near chance for the confusion pairs we deliberately target; a 40% score on the first session is the expected, correct, and maximally demotivating outcome. **[FLAG D-6]** — `@sc-pedagogy` to confirm; a progress-over-time view in v1.1 is the better home for the number.

**Drill length.** **[SPEC] 12 items, ~90 seconds**, presented as "about 2 min". **[FLAG D-7]** — invented by me to match the 5-minute session ethos. Neither pedagogy nor the PRD specifies a drill length. `@sc-pedagogy` owns this.

### S7 — Session complete

**Purpose.** An unambiguous, earned end. The learner closes the app. (BA US-3.)

**Layout**

```
┌──────────────────────────────────────┐
│                                      │
│                 ✓                    │  48 pt glyph, accent
│                                      │
│              Done.                   │  ui-title-m, ink-primary
│      4 minutes · 14 words            │  ui-body, ink-secondary
│                                      │
│  ─────────── hairline ─────────────  │
│                                      │
│   About 5 more minutes available     │  ui-body — only if more is due
│   ┌──────────────────────────────┐   │
│   │       Another 5 minutes      │   │  56 pt, OUTLINED not filled
│   └──────────────────────────────┘   │
│                                      │
│   ┌──────────────────────────────┐   │
│   │            Done              │   │  56 pt, accent fill — primary
│   └──────────────────────────────┘   │
│                                      │
│   A couple of words are giving you   │  F12, ui-footnote, ink-secondary
│   trouble — we'll come back to them  │
│   properly soon.                     │
│                                      │
│   Your progress hasn't backed up     │  F8, ui-footnote, warn-ink
│   in a while.                        │
└──────────────────────────────────────┘
```

**[SPEC] Retrospective work may be counted; prospective work may not.** "14 words" is allowed here. "about 5 more minutes" is required there. **[RATIONALE]** Pedagogy §5's prohibition targets the number that makes a learner quit *before* starting; a count of what they just finished is the opposite object. The unit is **words**, not cards, matching the learner-facing denomination in PRD OQ-7. Where a session's cards span *n* words, report *n*.

**[SPEC] "Another 5 minutes" is outlined and "Done" is filled.** Continuing is explicitly opt-in (BA AC 5-2, AC 3-4) and the visual hierarchy has to say so. Nothing auto-continues, and cards that became due during the session are never rolled into the finished one.

**[SPEC] No streak, no XP, no confetti, no share sheet, no daily goal ring.** (PRD §5.6.) The checkmark and the word "Done." are the entire celebration. **[RATIONALE]** This is a deliberate bet registered as PRD R5; the design must not smuggle a streak back in as a "days active" chip.

**[SPEC] Account prompt placement.** After the **first completed session only**, and thereafter at most once per 7 days: a dismissible row *below* the Done button, `ui-footnote`, offering backup. Never a modal, never before a completed session. (PRD OQ-10.)

**States:** standard · with-more-available · with-leech-line (F12) · with-backup-warning (F8) · catch-up variant (headline "Done." unchanged; sub-line adds "About 12 minutes a day for a week clears the rest.").

**Re-entry.** If the learner returns to review with nothing due, they get **S1b** — not a second S7. (BA AC 3-5.)

### 5.3 Shared card chrome

A 44 pt-tall bar above every card, `surface`, no border.

| Element | Spec |
|---|---|
| **Undo** | Left, 44×44. §S5. |
| **Progress bar** | Centre, flexible width, 4 pt tall, radius 2, `hairline` track, `accent` fill. |
| **Exit** | Right, 44×44, `ink-secondary` glyph. Leaves immediately, no confirmation. |

**[SPEC] The progress bar is monotonic — it never moves backwards.** Denominator = `planned_card_count + reinsertions_so_far`. An `Again` re-insertion widens the denominator so the bar *slows*; it never reverses. **[RATIONALE]** A bar that goes backwards when you fail a card is a punishment mechanic, and it is the exact moment a struggling learner is most likely to quit.

**[SPEC] The bar carries no tick marks, no segments, no numeric label, and no accessible value expressed in cards.** Its screen-reader value is a percentage. (PRD C1, and §0's third constraint.)

**[SPEC] The minutes label is not persistent chrome.** It is shown on S1, disappears on the first card, and returns once — as `ui-caption`/`ink-secondary` text above the bar reading **"nearly done"** — when progress crosses 80%. **[RATIONALE]** A live countdown recomputed every card either jitters (undermining trust) or is smoothed into a lie. One honest signal at the end beats a continuous approximation.

---

## 6. Accessibility

NFR-5 requires a full session completable by screen reader and by keyboard/switch control alone, 44×44 pt targets, and Chinese text respecting dynamic type to 200% without truncating the prompt.

### 6.1 Contrast and targets

- All text ≥ **4.5:1**; we do not take the 3:1 large-text allowance even where the hanzi prompt qualifies for it. Measured values in §3.3.
- Load-bearing non-text UI — the `Again` border, the focus ring, the progress fill against its track — ≥ **3:1**. Decorative hairlines are exempt and are never the sole boundary of a control (§3.3).
- Every interactive element ≥ **44×44 pt**, including the disabled Undo and the sentence-audio button. Grade buttons are 56 pt tall.
- Adjacent targets are separated by ≥ 8 pt (`sp-2`).
- **[SPEC]** Nothing is conveyed by colour alone. Grade buttons differ by label, fill style and position; drill options by diacritic, contour glyph and numeral; the deferred and leech states by text.

### 6.2 Screen-reader labelling of hanzi

**[SPEC] A hanzi run is exposed with its actual characters and an explicit `lang` of `zh-Hans` or `zh-Hant`.** Never a transliteration, never an English description, never a spelled-out Unicode name. This makes the platform select a Mandarin voice with the correct glyph-language.

**[SPEC] The RECOGNIZE prompt is labelled as the bare hanzi and nothing else.** No hint, no "Chinese word", no character count.

### 6.3 Screen-reader labelling of pinyin — the rule that matters

Left alone, an English TTS voice reads `xuéxí` as something like "zoo-eff-see" and reads `ǖ` as "u with diaeresis and macron". Both are useless; the second is actively hostile.

**[SPEC] Every pinyin run gets `lang="zh-Latn-pinyin"` and an explicit accessible label built from the structured pinyin — `[{initial, final, citation_tone}]` — which we already store (pedagogy §4, PRD D2).**

```
label(syllable) = "<english-respelling>, tone <n>"        n in 1..4
                = "<english-respelling>, neutral tone"    for tone 0
label(word)     = join(labels, "; ")

  xuéxí   ->  "shweh, tone 2; shee, tone 2"
  lǜ      ->  "lyu, tone 4"
  nǚ      ->  "nyu, tone 3"
```

**[SPEC] The tone is always spoken as a word.** Never silence, never "tone 5", never left to the diacritic. The neutral tone is spoken as "neutral tone".

**[SPEC] The respelling table is authored content, keyed on `(initial, final)`, and is part of the catalogue build** — roughly 400 rows for the full pinyin syllabary. It is not generated at runtime and not machine-transliterated. **[FLAG D-8]** — this is a small content deliverable nobody has been assigned; it belongs with the catalogue work.

### 6.4 The RECOGNIZE / screen-reader conflict

**[FLAG D-9] — an accessibility risk I could not resolve in v1.**

A `RECOGNIZE` card asks the learner to recall pronunciation and meaning from the written form. A screen reader, given the hanzi with `lang="zh-Hans"`, will **speak the word** — which hands the blind learner the pronunciation half of the answer before they have attempted retrieval. There is no labelling trick that avoids this: any label that suppresses the pronunciation also makes the element unidentifiable, and any label that identifies it leaks something.

What I am specifying for v1:

- Label the prompt with the real hanzi and the correct `lang` (§6.2). A partially-leaked card the learner can operate beats an unlabelled one they cannot.
- **[SPEC]** Stamp `a11y_tts_prompt = true` on the review event whenever the prompt was read by an assistive service, so `@sc-pedagogy` can exclude those reviews from calibration (§9.2) and tone analysis rather than silently fitting a model to them.
- Do **not** offer a "screen reader mode" that changes the card's direction, and do **not** quietly substitute a different card type. Either would be a scope invention.

Routed to `@sc-po` and `@sc-pedagogy` for v1.1: a `RECOGNIZE`-equivalent for non-visual learners is a genuine product question (gloss → recall-the-hanzi-by-listening is the obvious candidate, but that is close to `PRODUCE` and needs pedagogy's view), not a labelling bug.

### 6.5 Focus order and switch control

**[SPEC] The revealed card exposes its answer as a single accessibility container**, so a switch user reaches the grade in three moves, not eleven.

| Order | Element | Announcement |
|---|---|---|
| 1 | Answer container | "Answer. 学习. shweh tone 2, shee tone 2. To study; to learn. Measure word: 门. Example: 我每天学习中文 — I study Chinese every day. Double-tap to explore." |
| 2 | **Again** | "Again. I didn't recall this. Button." |
| 3 | **Good** | "Good. I recalled this. Button." |
| 4 | Undo | "Undo last grade. Button." / disabled: "Undo. Unavailable — no grade to undo." |
| 5 | Exit | "Exit session. Button." |
| 6 | Progress | "Session progress, 40 percent." |

Drilling into (1) exposes hanzi, pinyin, play-audio, gloss lines, measure word and sentence as separate elements in visual order.

**[SPEC] Grade button labels include the meaning, not just the word.** "Again" alone is ambiguous out of visual context — again *what*?

**[SPEC] The prompt state's focus order is:** prompt (announced as the hanzi) → **Show answer** → Undo → Exit → progress. The whole content region is a single activation target for reveal.

**[SPEC] Hardware keyboard:** `Space` or `Enter` reveals; `1` / `Left` = Again, `2` / `Right` = Good; `Cmd/Ctrl+Z` = Undo; `Esc` = exit. Focus ring is 3 pt `focus-ring` with a 2 pt offset, visible on every focusable element in both themes.

**[SPEC] Live-region announcements** (polite): reveal → the answer container's text; grade → "Recorded. Next card."; undo → "Undone. 学习, ungraded."; completion → "Session complete. 4 minutes, 14 words."

### 6.6 Dynamic type

**[SPEC] All three type scales respond to the OS setting to 200%.** The prompt fitting rule (§3.2) re-runs at the scaled size and the prompt **never truncates** (NFR-5). The answer block scrolls; the grade bar and chrome do not. Grade buttons grow in height with the label and stay side-by-side to 200% at 375 pt (the label wraps to two lines before the buttons stack); above 200% — accessibility sizes — they stack vertically, Again above Good, each 56 pt minimum.

### 6.7 Reduced motion

Per §3.5: all translate and scale become a 100 ms opacity cross-fade; the progress bar snaps; the drill's correct-answer pulse becomes a static fill; nothing is removed. **[SPEC]** The Reveal transition specifically must remain a *single* state change under reduced motion — a cross-fade of the whole card, not a sequence.

### 6.8 Audio-independent operation

**[SPEC]** Covered by F14: a **Skip listening cards** setting suspends all `LISTEN` cards (preserving FSRS state, never deleting) and hides the tone drill. `RECOGNIZE`-only sessions are complete, valid sessions. **[FLAG D-3]** — this interacts with PRD §9.7's "`LISTEN` share of reviews ≥ 40%" guardrail: learners with this setting on **must be excluded from that metric's denominator**, or a genuine accessibility accommodation will read as our differentiator failing. `@sc-po` to confirm.

---

## 7. Component inventory

Built from tokens; no component holds a literal value.

| Component | Notes |
|---|---|
| `HanziPrompt` | Implements the §3.2 fitting rule. Props: `text`, `script` (hans/hant). |
| `PinyinRun` | Precomposed NFC, `lang="zh-Latn-pinyin"`, a11y label from structured pinyin. Props: `syllables[]`, `size`. |
| `GlossList` | Max 3 senses + `+n more`; never truncates a sense. |
| `MeasureWordChip` | Nouns only; hanzi at `hz-inline`. |
| `ExampleSentence` | `hz-sentence` + Latin gloss; CJK line-breaking; target word unbreakable. |
| `AudioButton` | 96 / 56 / 44 pt sizes; playing / idle / muted / failed. |
| `GradeBar` | Two-button default, four-button variant, `ShowAnswer` slot. |
| `SessionChrome` | Undo + monotonic progress + Exit. |
| `MinutesEstimate` | Bucketed; reserved-width placeholder. |
| `ToneOptionTile` | Diacritic + contour glyph + numeral; ≥ 80 pt. |
| `ToneContourGlyph` | 5-level pitch line, 4 variants + neutral. |
| `CardTypeChip` | 认 Recognise / 听 Listen. |
| `BlockingErrorSheet` | F10 only. |
| `EmptyState` | S0 and S1b compositions; deliberately different. |

---

## 8. What constrains engineering

Pulled out so it does not get lost in the prose.

1. **NFR-2 and animation are separate budgets.** Durable write + next-card content resolved + first frame painted ≤ 150 ms p95. The Advance transition plays on top and never gates input. The incoming card is tappable from frame one. (§3.5.)
2. **Touch-down time, not touch-up, disambiguates the reveal tap from a grade tap.** No blanket input lockout. (§3.5.)
3. **The prompt fitting rule is deterministic and must be implemented as specified**, including at scaled dynamic-type sizes. It is measured against `content_width − 2×sp-5`. (§3.2.)
4. **`lang` is a per-element property sourced from the word's own script field.** Not a global setting, not inferred from the codepoint. (§4.1.)
5. **Line-height is resolved to absolute pt in any block that can contain hanzi.** (§4.4.)
6. **The catalogue build fails on a codepoint the resolved font stack cannot render.** A subsetted Ext-B fallback ships in the binary. (§4.1.)
7. **Pinyin is stored and emitted NFC-precomposed**, and pinyin-bearing blocks are never height-clipped. (§4.2.)
8. **The progress denominator is `planned + reinsertions`**, so the bar is monotonic. (§5.3.)
9. **Minutes are bucketed, not exact.** (§S1.)
10. **The queue builder excludes `LISTEN` cards without cached audio and backfills from `RECOGNIZE`** before the session starts. (F13.)
11. **A LISTEN card whose playback fails at runtime is dropped without a grade.** (§S4.)
12. **Review events carry three design-originated fields:** `a11y_tts_prompt`, `audio_unheard`, `replays`. All three exist so bad measurements can be excluded rather than silently fitted. (§6.4, §S4.)
13. **Offline is not a UI state.** No banner, no badge, nothing in the loop. The only connectivity-related surface in the whole feature is one line on S7 after a 7-day/5,000-event backup gap. (F7, F8.)
14. **The durable-write failure sheet is the only blocking modal in the feature.** (F10.)

---

## 9. Acceptance criteria I could not satisfy visually

Per charter step 1, flagged rather than quietly worked around.

| AC | Issue | Disposition |
|---|---|---|
| **BA AC 1-2** *"the total card count … is displayed"* | Directly contradicts PRD C1 and pedagogy §5. | Superseded by PRD C1. Realised as bucketed minutes + a monotonic proportional bar. The count is fixed internally; it is never rendered. |
| **BA AC 5-1** *"shown both the session size and the true total backlog"* | Superseded by PRD C2. | Qualitative backlog line on S1c. No number. |
| **BA AC 4-2** review-ahead from the empty state | Cut by PRD C5. | S1b offers the tone drill and adding words instead, so it is not a dead end. |
| **BA AC 7-6** blocked state, first run + no network | PRD OQ-10 makes it unreachable in v1 (bundled catalogue, no account needed). | **Not designed.** If `@sc-tech-lead` finds a path where it *is* reachable, it needs a screen and I need to know. |
| **NFR-5** full session by screen reader | Achievable mechanically; **pedagogically compromised for `RECOGNIZE`.** | §6.4, flag **D-9**. Unresolved. |
| **NFR-5** dynamic type to 200% without truncating the prompt | Satisfied by the fitting rule + scroll container. | Assert in QA at 375 pt × 200% × a 6-character word. |

---

## 10. Open design questions

| ID | Question | Owner |
|---|---|---|
| **D-1** | Is there any notification entry point in v1? PRD §5.6 refuses guilt notifications; a neutral learner-set reminder would need its own design. | `@sc-po` |
| **D-2** | Confirm the queue builder can exclude `LISTEN` cards lacking cached audio *before* the session starts, within NFR-1. | `@sc-tech-lead` |
| **D-3** | **Skip listening cards** accommodation — accept the setting, and exclude those learners from the `LISTEN`-share guardrail (PRD §9.7)? | `@sc-po` |
| **D-4** | No tone colour-coding. Confirm — users will ask for it, and Pleco/Hanping have set the expectation. | `@sc-pedagogy` |
| **D-5** | Is device-mute reliably detectable on both platforms, so a LISTEN card is never graded on silence? | `@sc-tech-lead` |
| **D-6** | Should the tone drill show an accuracy score at completion? I have specified no. | `@sc-pedagogy` |
| **D-7** | Tone-drill length: I invented 12 items / ~90 s to match the 5-minute session. Neither source document specifies it. | `@sc-pedagogy` |
| **D-8** | The pinyin→English-respelling table (~400 rows) for screen-reader labels is unassigned content work. | `@sc-po`, content |
| **D-9** | **Accessibility risk, unresolved.** A screen reader speaks the `RECOGNIZE` prompt, leaking pronunciation before retrieval. Mitigated by an exclusion flag on the event; not fixed. Needs a v1.1 product answer. | `@sc-po`, `@sc-pedagogy` |
| **D-10** | Left-handed mirroring of the grade bar — is it an explicit setting, or read from an OS signal? No OS exposes handedness directly. | `@sc-po` |
| **D-11** | Interleaving is ON and the card-type chip is my mitigation for the resulting task-switch cost. Worth measuring: median latency on a card whose type differs from its predecessor. | `@sc-pedagogy`, `@sc-po` |

---

## 11. If we go to Figma next

Not built here — this is a written spec by request. What I would build, in this order:

1. **Variable collections** — `spacing`, `type/ui`, `type/hanzi`, `type/pinyin`, `color/light`, `color/dark`, `motion`. Two modes (light/dark) on the colour collection, and a **dynamic-type mode set** (100% / 200%) on the three type collections, so every frame can be flipped to the accessibility case rather than redrawn.
2. **A CJK type-specimen page** — every step of all three scales, rendered with the §4.2 validation string, plus SC/TC glyph-variant pairs side by side. This is the artifact that catches a bad font substitution before it reaches a build.
3. **Component set: `GradeBar`** — variants for 2-button / 4-button / show-answer, × pressed states, × light/dark, × 100%/200%. It is the most-used object in the product and deserves to be the most rigorously specified.
4. **Component sets** for `HanziPrompt` (four fitting steps), `AudioButton`, `ToneOptionTile`, `CardTypeChip`, `MinutesEstimate`.
5. **Screen frames** — S0, S1, S1b, S1c, S2, S3, S4-prompt, S4-revealed, S5 (component page), S6 (three feedback states), S7 (five variants), plus F10's blocking sheet, at 375 pt and 430 pt.
6. **A prototype of the loop only** — S2 → S3 → S2, with the real Reveal and Advance timings, so the 150 ms/180 ms feel can be judged rather than argued about. This is the single most valuable prototype in the feature.
7. **An accessibility overlay page** — focus order numbered on S3 and S6, contrast annotations, and the 44 pt target grid laid over the grade bar and drill tiles.
8. **Code Connect** mappings once `@sc-dev` has component names, so the tokens in §3 have exactly one source of truth.
