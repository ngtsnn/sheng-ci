# Sheng Ci — PRD v1

**Owner:** `@sc-po`
**Status:** Decided. Supersedes the open questions addressed to `@sc-po` in `docs/discovery/daily-review-session.md`.
**Date:** 2026-08-25
**Inputs:** `docs/discovery/daily-review-session.md` (BA), `docs/pedagogy/review-loop.md` (Pedagogy)

---

## 0. How to read this

Claims are labelled:

- **[FACT]** — verified against a cited source. URL given.
- **[JUDGEMENT]** — my call. Argued, not proven. These are what to attack.
- **[ASSUMPTION]** — a decision made on thin evidence, listed again in §11 with the experiment that would kill it.

Where this document contradicts an acceptance criterion in the BA discovery doc, the contradiction is called out explicitly in §7. Silence means the BA's AC stands.

---

## 1. The question this document has to answer

> Why would a serious Chinese learner use Sheng Ci instead of Anki plus Pleco, which are free and already installed?

Everything below is subordinate to that. If the answer is weak, the correct decision is not to ship.

### 1.1 What Anki + Pleco actually is

It is a strong incumbent and it must be described honestly before it can be beaten.

- Pleco's core dictionary is free; the flashcard add-on ships in the **Basic Bundle at US $29.99**, with a Professional Bundle at **$59.99** — one-time, not subscription. **[FACT]** — [pleco.com pricing](https://www.pleco.com/products/pleco-for-iphone-ipad/pricing-bundles/)
- Anki is free on desktop and Android; **AnkiMobile on iOS is $24.99 one-time, rated 4.0 from ~2,300 ratings**. **[FACT]** — [App Store](https://apps.apple.com/app/id373493387)
- Between them they cover: the best Chinese dictionary on any platform, unlimited card templating, a mature scheduler, cross-platform sync, and an enormous ecosystem of shared decks.

A product that competes on "spaced repetition for Chinese vocabulary" against that stack, generically, loses. We need to compete where the stack is structurally weak, not where it is merely old.

### 1.2 Where the stack is structurally weak

Five gaps, each evidenced, each one Sheng Ci can close and neither incumbent can close without becoming a different product.

**(a) Card creation is the tax, and it is enormous.**
Pleco has no bulk export of a user's dictionary lookups into Anki. One learner describes hand-entering cards one by one: *"I decided to add each card one by one, manually... It's been days (close to 2 weeks lol)."* The same post asks for pinyin with diacritics because Pleco exports `he2` rather than `hé`, and notes Pleco's licensed TTS voice **cannot be used outside Pleco** — so the audio does not travel with the card. **[FACT]** — [Pleco Forums](https://www.plecoforums.com/threads/my-experiences-with-pleco-anki-droid-some-improvements-that-pleco-could-use.5846/)
On the Anki side, learners report you must *"learn XML and all their weird concepts"* to build custom cards, and one long-time user estimates **only about 1 in 20 new students actually end up using Anki as intended**. **[FACT]** — [Chinese-Forums](https://www.chinese-forums.com/forums/topic/64243-whats-better-than-pleco-and-anki-these-days/)

**(b) The best-evidenced scheduler is off by default, in both apps.**
FSRS is **not** Anki's default. It is an opt-in toggle at the bottom of deck options, per-preset; with it disabled Anki runs SM-2. **[FACT]** — [Anki manual, deck options](https://docs.ankiweb.net/deck-options.html). The Anki maintainer's own reason, in 2024: *"it will take time to iron out the integration kinks, and it doesn't currently work for everyone."* **[FACT]** — [Anki Forums](https://forums.ankiweb.net/t/why-isnt-fsrs-the-default-scheduler/40455); still under discussion in Dec 2024 at [ankitects/anki#3616](https://github.com/ankitects/anki/issues/3616).
Per `docs/pedagogy/review-loop.md` §1, FSRS with *published defaults and zero user data* scores log loss 0.3629 / RMSE 0.0910 against SM-2's ancestors and beats every classical scheduler in the benchmark. The default matters more than the option: the majority of Chinese learners on Anki are running a 1987 algorithm because a checkbox is off.

**(c) Nobody grades tone.**
Self-grading is not merely imprecise, it is admitted-to-be dishonest. Olle Linge (Hacking Chinese) describes catching himself *"choosing a higher grade than I actually deserve"* and calls it *"akin to actual cheating"*; commenters describe passing themselves for *"just a momentary lapse"*. On tone specifically Linge's position is unambiguous: *"tone mistakes should be treated as equally serious as other major problems. If the character is 中, zhong1 is the only correct answer, zhong2 is as wrong as zhang1."* **[FACT]** — [Hacking Chinese](https://www.hackingchinese.com/about-cheating-spaced-repetition-and-learning-chinese/)
No product in the surveyed set grades tone as a first-class field or diagnoses per-user tone confusions. Duolingo Chinese: *"Tones and pronunciation are pretty much completely ignored."* **[FACT]** — [All Language Resources](https://www.alllanguageresources.com/duolingo-chinese-review/)

**(d) Listening is the modality everyone skips.**
Per pedagogy §2, advanced L2 Mandarin learners hit **69.1%** on tone-mismatched targets versus **88.0%** on vowel-mismatched — a 19-point gap in the opposite direction from natives. A hanzi-only deck never touches this. Skritter, the most serious Chinese SRS product at ~$15/month, is reviewed as strong on handwriting but *"lacks extensive listening, speaking, and reading practice"* and *"missing sophisticated leech detection."* **[FACT]** — [Hacking Chinese, Skritter review](https://www.hackingchinese.com/skritter-chinese-review-boosting-your-character-learning/)

**(e) Both apps show the learner a number that makes them quit.**
The observed failure is documented: a learner running parallel Pleco and Anki decks reports *"maybe 400-500 cards per day"*, described by another as *"very heavy"*, with the forum consensus being to consolidate into one system. He abandoned the dual approach. **[FACT]** — [Chinese-Forums](https://www.chinese-forums.com/forums/topic/63221-using-both-anki-flashcards-and-pleco-at-the-same-time/) Neither app throttles new-card inflow on current load; both display a raw due count.

### 1.3 The answer

> A serious learner uses Sheng Ci because **the deck is the product and they never build it** — and because it is the only tool that treats a wrong tone as a wrong answer.
>
> Anki gives you a scheduler and asks you to become a card author. Pleco gives you a dictionary and asks you to become an exporter. Sheng Ci gives you a word: you tap it once and get a correctly-built recognition card and a listening card, with native audio, structured tone-marked pinyin, the measure word, and a canonical sentence on the back — scheduled by FSRS-6 on day one rather than by a checkbox you never found. It is the only Chinese SRS that separates recognition from listening by default, that will later mark `mai` for 买 mǎi as *wrong*, and that tells you "about twelve minutes today" instead of "847 cards due."

**Positioning statement (canonical):**

> **Sheng Ci is for the committed adult learner past the beginner apps — roughly HSK 2 to HSK 5 — who has accepted that vocabulary needs spaced repetition and has either bounced off Anki's authoring burden or is quietly losing to a backlog. For them, Sheng Ci is the vocabulary trainer that already knows Chinese: zero card authoring, recognition and listening scheduled independently from day one, tone graded rather than eyeballed, and a daily load that is throttled to what they actually complete. Anki is a better general-purpose SRS and Pleco is a better dictionary. Sheng Ci is a better *Chinese vocabulary habit*, and it is the only one of the three that will still be honest with you about your tones.**

### 1.4 Where we do not compete

| Incumbent | What they own | Price | Our stance |
|---|---|---|---|
| **Pleco** | The dictionary. Nothing is close. | $29.99 / $59.99 one-time | Integrate, never compete. Deep-link out. |
| **Anki** | General-purpose SRS, templating, ecosystem | Free / $24.99 iOS | Concede power-user templating entirely |
| **Skritter** | Handwriting and stroke order | ~$15/mo | Non-goal (§5). Concede. |
| **Du Chinese** | Graded reading library | $14.99/mo, $119.99/yr | Non-goal. Complementary. |
| **HelloChinese** | Beginner course scaffolding; content *"only go[es] up to around the elementary level"* [FACT — [ALR](https://www.alllanguageresources.com/hellochinese-review/)] | $8.99/mo–$119.99/yr | We start where they stop |
| **Duolingo** | Beginner funnel and habit | Freemium | Not our user |
| **LingQ / Migaku** | Sentence mining from arbitrary media | Subscription | Non-goal in v1 |
| **Hack Chinese** | Closest direct competitor: web SRS, curated Chinese lists, no authoring | ~$12/mo [FACT — [Capterra](https://www.capterra.com/p/231719/Hack-Chinese/)] | **The real competitor.** We beat it on listening, tone grading, offline mobile, and load throttling. |

**[JUDGEMENT]** Hack Chinese, not Anki, is the competitor to watch. It has already made the "curated Chinese lists, no authoring" bet. Our differentiation against it is entirely the pedagogy doc's content: separate LISTEN scheduling, tone-as-failure, and the perception drill.

---

## 2. The one thing that must be true

> **Adding a word costs one tap and produces a complete, correctly-built, offline-playable multi-modal card set. The learner authors nothing, ever.**

If a learner still has to type a gloss, pick a sentence, find audio, or fix pinyin, we have built a worse Anki and should not ship. Every other feature in this document is negotiable. This one is the product.

**Falsifiable v1 gate:** median time from "learner sees an unknown word" to "word is scheduled, with audio, offline" is **under 5 seconds**, and **zero** text fields are presented to the learner in that flow.

---

## 3. Target user

Primary persona is the BA's **Mei** — the daily habitual, 15–40 cards a morning, offline on a train. She is the user the loop is designed for and the one whose retention we measure.

**Tom** (the returner with a 1,400-card backlog) is a *failure mode we prevent*, not a segment we court. The load throttle (§4, D3) exists so Tom is never created.

**Priya** (night owl, crosses timezones) is an edge-case carrier, correctly handled by the BA's §9 which I confirm in full (§6, OQ-5).

Explicitly **not** our v1 user: the absolute beginner (HelloChinese and Duolingo serve them better and cheaper), and the Anki power user with a 20,000-card custom deck and a working template (we cannot beat their sunk cost, and we should not try).

---

## 4. Positions on the four flagged wrong-defaults

The pedagogy doc escalates four decisions above the rest — §2 (*"does not survive being deferred"*), §4 (*"the most consequential item in this document"*), §5 (*"**Flag:** a 20 new cards/day default... is wrong here"*), §6 (*"**Flag:** putting the example sentence on the front... is the likely default and it is wrong"*). Those four are addressed here. My position on the remaining rows of pedagogy §8 is in §4.5.

### D1 — Card granularity (pedagogy §2). **ACCEPT the schema in full. Partially defer the surface. Dated.**

**Accepted without modification:** three card types, three independent FSRS states, one shared word entity, created day one. This is a one-way door and the schema costs nothing.

**The trade-off, stated:** pedagogy wants `RECOGNIZE`, `LISTEN` **and** `PRODUCE` all playable at launch. `PRODUCE` is by a wide margin the most expensive of the three — typed input, tone-aware grading, sandhi tolerance, edit-distance typo handling, cloze sentence content for every word. Shipping it in v1 costs roughly five person-weeks and delays every other item.

**My decision, and why it is not a dodge:** pedagogy's own rule gates `PRODUCE` behind `RECOGNIZE` reaching **stability ≥ 21 days and 3 successful reviews**. That means *no v1 learner can see a PRODUCE card in their first three weeks* — the gate is load-bearing here. So:

- **v1:** `RECOGNIZE` and `LISTEN` are playable. `PRODUCE` card rows are **created, persisted and locked** from the moment a word is added, with real FSRS state initialised. No history is lost. The one-way door stays open.
- **v1.1:** the `PRODUCE` player ships. **Hard commitment: v1.1 must ship within 21 days of the first production user.** This is a dated dependency, not a "later", and it is tracked as a release blocker on v1 itself.

**The risk I am accepting:** if v1.1 slips past day 21, cohort 1 accumulates unlockable cards and the tone-error log starts empty for our first users. Mitigated by making the gate day (`first_user_date + 21`) a visible release milestone in the backlog.

**What I am cutting outright:** `WRITE` (handwriting) and `CLOZE` are not v1 or v1.1. `CLOZE` promotes at stability ≥60 days, which no v1 user reaches inside the measurement window — a free cut. `WRITE` is a non-goal (§5).

### D2 — Tone (pedagogy §4). **ACCEPT in full. No softening. Nothing traded away.**

Wrong tone with correct segments is **rating 1, a failure**. Structured pinyin — `[{initial, final, citation_tone}]` per syllable, citation tone stored separately from surface tone — ships in the **v1** schema even though the grader that consumes it ships in v1.1. Sandhi leniency (grade citation tone in isolation, accept sandhi in context) is specified in v1 and implemented with the grader.

There is no scope argument on the other side of this. The schema is cheap now and unrecoverable later, and the position is independently corroborated outside the pedagogy doc — Linge's *"zhong2 is as wrong as zhang1"* above. **[FACT]**

**Where I go further than pedagogy:** the **tone perception drill** (multi-talker minimal-pair 4AFC, own independent schedule) ships in **v1**, ahead of the `PRODUCE` grader that would normally feed it. Rationale: Wang et al. 1999 (+21 points tone ID, **+25 on a novel talker**, still present at six-month follow-up) is the single strongest learning-outcome claim available to this product, it is not derived from our own scheduler, and no competitor ships anything like it. Seeding it from a population tone-confusion prior rather than the user's own matrix costs us precision and buys us a genuine differentiator on day one. **[JUDGEMENT]**

### D3 — Daily load (pedagogy §5). **ACCEPT in full. Override the BA.**

- Default **8 new words/day**, not 20 cards. Accepted.
- The new-words slider **must display projected steady-state minutes/day at the chosen setting** before the learner commits. Accepted, and I am making it a hard AC, not a nicety — it is the cheapest retention intervention in either input document.
- **Load-based new-card throttle ships in v1**, exactly as specified (0 / 50% / 100% against the trailing 7-day median completed). Accepted.
- **No hard review cap.** Accepted — a cap hides debt rather than reducing it.

**This overrides BA OQ-6 / US-5 AC-1** (default cap of 100 cards). See §7 for the AC rewrites.

**Where pedagogy and the BA are both partly right:** the throttle prevents Tom from being *created*; it does nothing for a Tom who *arrives* with an existing backlog, which is the case US-5 was written for. Both mechanisms ship: throttle for the healthy user, and a bounded **catch-up session** (60 cards / 15 minutes, ordered by descending retrievability, per pedagogy §5) for the user already in debt. The catch-up session is a bound on presentation, not a cap that hides due cards.

### D4 — Context on the card front (pedagogy §6). **ACCEPT in full. Free.**

`RECOGNIZE` front: hanzi alone. No pinyin, no sentence, no image. Sentence and pinyin on the back, always. `LISTEN` front: audio alone for the first ~3 reviews, then audio-in-sentence.

This is a template decision with essentially zero build cost and an unbounded downstream cost if wrong: a front-side sentence converts retrieval into inference, and every FSRS stability estimate is then fitted to a signal meaning "could guess from context". There is nothing to trade.

### 4.5 — Positions on the remaining pedagogy §8 rows

| Pedagogy position | My call |
|---|---|
| Two buttons (Again / Good); log 4-value internally; 4-button as off-by-default advanced setting | **Accept.** Plus undo — see §6, OQ-11. |
| Reject the confidence slider | **Accept.** |
| FSRS-6, published defaults, desired retention 0.90, never expose the raw number | **Accept.** Light/Standard/Thorough as named modes. |
| Bury siblings, min 1-day gap between cards of one word | **Accept, and it is a v1 blocker.** Cheapest high-impact item in the backlog (§9). |
| Leech at 6 lapses → re-teach flow, never auto-suspend | **Partial.** v1: detect, remove from normal queue, park with a plain "we'll come back to this". v1.1: the full re-teach flow (components, mnemonic, reintroduce). At 8 words/day the first leech appears around week 4–6, so v1 must not *auto-suspend* — that part is non-negotiable — but the rich re-teach UI can wait. **This is a real cut.** |
| Simplified/traditional as a per-word field | **Accept.** Schema day one. |
| Lexeme identity keyed on `(simplified, traditional, pinyin, sense_id)`, never the hanzi string | **Accept.** Gate item. |
| Per-user FSRS optimisation; Sheng Ci population parameter set | **Defer, and it is free.** Population fitting needs ~100 active users and per-user fitting needs 2,000 reviews — neither is reachable in v1 by definition. |
| Interleaving ON | **Accept.** |

---

## 5. Non-goals for v1

Written as refusals, with the reason. These prevent more waste than the goals create value.

1. **Handwriting / stroke-order production (`WRITE`).** Skritter owns it at ~$15/mo and does it better than we would. A review of Skritter concedes handwriting is *"unnecessary for those focused purely on reading and listening"* **[FACT]** — [Hacking Chinese](https://www.hackingchinese.com/skritter-chinese-review-boosting-your-character-learning/). Highest cost per item in the pedagogy doc, lowest evidence-per-hour for our user's goal.
2. **Grammar, lessons, courses, any curriculum.** HelloChinese and Duolingo own beginner scaffolding and plateau at elementary. We start where they stop.
3. **A graded reading library.** Du Chinese owns it at $119.99/yr.
4. **Sentence mining from arbitrary media, browser extensions, Netflix/YouTube import.** Migaku and LingQ own this. It is also the single largest scope sink available to us.
5. **Speech recognition / pronunciation *production* scoring.** We drill tone *perception*; we do not score tone production. ASR tone scoring is unreliable enough to generate false failures on precisely the metric we are claiming credibility for. Perception in, production out.
6. **Streaks, leaderboards, gamified daily goals, guilt notifications.** No streak counter in v1. This is a deliberate bet against the category norm and is registered as risk R5 (§10). `day_key` is still built — it is needed for the daily new-word cap and the throttle's 7-day median — but nothing renders it as a streak.
7. **Social features, shared decks, a deck marketplace.**
8. **Being a dictionary.** Pleco wins. We deep-link to it.
9. **Anki import.** Foreign card templates violate every invariant the scheduler and grader rely on, and importing them is an unbounded support liability. Anki *export* ships in v1.1 as a data-portability commitment.
10. **Full bidirectional multi-device sync.** v1 is single-device, local-first, with **one-way encrypted backup of the review log**. Full sync is v1.1. See §7 for what this costs against the BA's US-7 and §8.4.
11. **A web app or a server-side scheduler.** Mobile only; client authoritative; server is a sync log. (Confirms the BA's assumption in OQ-8; `@sc-tech-lead` owns the final call.)
12. **Cantonese, or traditional-only.** Simplified-primary with a per-word traditional field and a display toggle.
13. **A free tier with unlimited words.** See §8.

---

## 6. Resolutions to the BA's open questions

Every OQ addressed to `@sc-po` is resolved here. OQ-1/3/4 are pedagogy-owned and are recorded with their current state.

| OQ | Owner | Resolution |
|---|---|---|
| **OQ-1** grade scale + algorithm | `@sc-pedagogy` | **Resolved by pedagogy §1/§3.** FSRS-6, published defaults, desired retention 0.90. Two buttons (Again/Good) mapping to FSRS ratings 1/3; 4-value rating stored internally. I accept without modification. |
| **OQ-2** new cards mixed with reviews? | `@sc-pedagogy`, `@sc-po` | **Mixed. One session.** Interleaving is ON per pedagogy §5. Daily new-word budget is 8, subject to the throttle. Separate sessions would double the cost of entering the app and break the "one uninterrupted pass" promise the whole loop is built on. |
| **OQ-3** backlog ordering | `@sc-pedagogy` | **Resolved by pedagogy §5, against the BA's inference.** Order by **descending retrievability** — most-likely-still-known first — not longest-overdue-first. The BA flagged this as its least defensible inference and was right to. **BA AC 5.3 is rewritten (§7).** |
| **OQ-4** review-ahead | `@sc-pedagogy` (open) | **Cut from v1 as a product decision.** Reviewing ahead at desired retention 0.90 shortens intervals and raises load — precisely what the throttle exists to fight — for a feature that only appears in an empty state. **BA AC 4.2 is removed (§7).** The `reviewed_ahead` field stays in the log schema so the feature remains addable. Pedagogy's OQ-4 remains formally open; nothing in v1 depends on it. |
| **OQ-5** day-boundary model | `@sc-po`, `@sc-pedagogy` | **Confirmed in full.** R1–R6 as written. 04:00 default day start, learner-configurable, timezone read at session start and frozen. `day_key` is used only for the new-word cap, the throttle median, and analytics — never for scheduling. No amendments. |
| **OQ-6** session cap: 100? cards or minutes? | `@sc-po` | **Overridden.** No hard review cap. Default session bound is **20 cards or 5 minutes**, whichever comes first, with an explicit end; multiple sessions per day are normal and expected. Catch-up sessions for a user in backlog are bounded at **60 cards / 15 minutes**. The bound is enforced **in cards** (deterministic, required by the BA's queue-snapshot rule) and **displayed in minutes** ("about 5 minutes"). Never a raw card count. |
| **OQ-7** card types — one card or several per word? | `@sc-po`, `@sc-pedagogy` | **Resolved: several.** One word entity, separate cards with separate FSRS state per modality (D1). "Due" is a property of a card. The learner's controls are denominated in **words**; the scheduler's units are **cards**; the UI never shows a raw card count, so the ambiguity the BA worried about never reaches the surface. |
| **OQ-8** server-side scheduler in v1? | `@sc-tech-lead` | **Product position: no.** Client-authoritative, server as an append-only sync log. Confirms the BA's assumption. `@sc-tech-lead` to ratify. |
| **OQ-9** 4-hour resume window | `@sc-po` | **Changed.** Resume until the **end of the current `day_key`**, not 4 hours. Rationale: sessions are now ~20 cards / 5 minutes, so a 4-hour window is over-built for the common case; the day boundary is a rule the learner already sets and understands; and it removes the arbitrary cliff between resuming at 3h59 and abandoning at 4h01. One rule instead of two. **BA AC 6.3/6.4 amended (§7).** |
| **OQ-10** anonymous / local-only use | `@sc-po` | **Yes. No account required to review.** Local-first. An account is required only for backup and (in v1.1) sync, and is prompted after the first *completed* session, never before. Combined with a starter catalogue bundled into the app binary, this makes the BA's AC 7.6 blocked state **unreachable in v1** — a scope reduction, not an omission. |
| **OQ-11** undo | `@sc-po`, `@sc-tech-lead` | **Ship in v1.** One level deep, previous grade only, within the session, as a **compensating `review_undo` event** referencing the original `review_id`. Never a delete, never a mutation. Rationale: two-button grading with auto-advance makes mis-taps frequent; a mis-tapped "Again" injects a false lapse into the data asset that pedagogy §7 calls the product's most valuable; and retrofitting compensation semantics into a log with millions of rows is exactly the migration pedagogy warns about. Cheap now, expensive later. |
| **OQ-12** per-card audio, offline? | `@sc-po`, `@sc-design` | **Yes, and offline is mandatory.** `LISTEN` is a launch card type; a listening card that needs a network is not a card. Audio for every scheduled card is prefetched with the queue and cached on device. Budget: ~15 KB/clip (Opus) × 2 clips/word ≈ **60 MB for a 2,000-word collection**. This does not conflict with NFR-8, which governs review-event upload, not content prefetch — but NFR-8 should be amended to say so. Hard dependency on `@sc-tech-lead` for the cache design. |

**One more, unasked:** BA §8.1's *"after 10 presentations of one card in a session, force-defer"* is too loose given a 20-card / 5-minute session — ten presentations of one card would consume half of it. **Product bound: maximum 3 presentations of a single card per session**, then defer to the next day. Routed to `@sc-pedagogy` to confirm the number against FSRS-6's `learning_steps: ["1m", "10m"]`, which already bounds same-day repetition.

---

## 7. Conflicts between the two input documents, and how they are resolved

The BA and pedagogy documents contradict each other in five places. Leaving these unresolved would ship both behaviours.

| # | BA says | Pedagogy says | Resolution |
|---|---|---|---|
| C1 | US-1 AC-2: *"the total card count for this session is fixed and displayed"* | §5: *"Never display '847 cards due'. Display 'about 12 minutes today'."* | **Both.** The count is fixed internally at queue construction (the BA's determinism requirement is correct and stands). The *display* is a progress indicator plus estimated minutes. **Rewrite AC 1-2:** "…the session's size is fixed at queue construction and surfaced to the learner as remaining time and progress, never as a raw card count." |
| C2 | US-5 AC-1: show *"both the session size and the true total backlog"* | §5: the raw number *is* the churn trigger | **Pedagogy wins.** **Rewrite AC 5-1:** the learner is shown the session as minutes and a qualitative backlog state ("you're behind — about 12 minutes a day for a week clears this"), never a raw backlog count. |
| C3 | US-5 AC-3 + OQ-3: longest-overdue-first | §5: descending retrievability | **Pedagogy wins.** **Rewrite AC 5-3:** ordering is by descending retrievability, deterministic, tiebreak on `card_id`. |
| C4 | Default session cap 100 cards (OQ-6) | 20 cards / 5 min, no review cap | **Pedagogy wins, with the BA's mechanism.** §6 OQ-6. |
| C5 | AC 4-2: offer "review ahead" from the empty state | §5's whole argument is about controlling load | **Cut the feature.** §6 OQ-4. |

Plus two amendments of my own:

- **AC 6-3 / 6-4:** resume window becomes end-of-`day_key`, not 4 hours (OQ-9).
- **NFR-8:** clarify that the <100 KB budget covers review-event sync only; content and audio prefetch is a separate, explicitly budgeted transfer (OQ-12).

Everything else in the BA document stands as written. In particular §9 (day boundaries), the scheduler contract in §6, the durability requirements in US-6, and NFR-1/2/3 are accepted without change — they are the strongest parts of the discovery work and the review loop should be built to them.

---

## 8. Business model *(low confidence — see R8)*

The market clears between $8 and $15 per month: HelloChinese $8.99/mo–$119.99/yr, Hack Chinese ~$12/mo, Skritter ~$15/mo, Du Chinese $14.99/mo or $119.99/yr. **[FACT]** — sources in §1.4.

**Proposal:** free up to **100 words** (enough to complete the activation window and roughly two weeks of study at the default), then **$6.99/mo or $49/yr**. Deliberately priced under Skritter, Du Chinese and Hack Chinese because v1's scope is narrower than all three.

**[ASSUMPTION]** Nothing in this section is validated. It is here so the metrics in §9 have a revenue column to point at, and it should be tested before v1 launch rather than reasoned about.

---

## 9. Success metrics

Baselines are unavailable — this is a greenfield product with no users. Every baseline below is marked `n/a` and the target is an **[ASSUMPTION]** unless it derives from a cited source. Targets are for **day 90 post-launch**.

### 9.1 The learning-outcome metric (primary)

**Words at Durable Stability, 30-day (WDS-30).** The count of *words* for which **every** active card type (`RECOGNIZE` and `LISTEN` in v1) has FSRS stability ≥ 30 days.

- **Why this and not retention:** retention rate measures the scheduler's calibration, not the learner's knowledge. A learner reviewing 20 easy cards at 95% retention has learned less than one reviewing 200 at 88%. WDS-30 counts what the learner can actually still do, in the unit they care about — words, not cards — and it cannot be gamed by reviewing more.
- **Why 30 and not 90:** intervals grow roughly 1 → 3 → 8 → 20 → 50 (pedagogy §5), so stability ≥30d is reachable around day 32 and words introduced up to ~day 58 can qualify inside a 90-day window. WDS-90 is unmeasurable at day 90 for all but the first ten days of words.
- **Target:** median **≥ 250 WDS-30** at day 90 for learners active ≥ 60 of those days. (At 8 words/day, ~464 words are introduced by day 58; 250 implies roughly 54% conversion after lapses and inactive days.) **[ASSUMPTION]**
- **North star, reported from day 180:** **WDS-90**.

### 9.2 The honesty metric

**Calibration RMSE(bins)** — predicted recall probability at review time against actual outcome, bucketed, computed on our own population.

- **Target ≤ 0.10**, against the published FSRS-6-with-default-parameters figure of **0.0910** on the open benchmark (pedagogy §1, [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark)). **[FACT — the benchmark figure; [ASSUMPTION] — that our population matches it.]**
- **This metric gates WDS-30.** If calibration is materially worse than the benchmark, WDS-30 is a number our own model made up and must not be reported externally. Reported together, always.
- Segmented by card type. Pedagogy §9 predicts `RECOGNIZE` and `LISTEN` have different stability dynamics; if RMSE diverges by card type, that is the trigger for the population parameter set.

### 9.3 The differentiator metric

**Novel-talker tone identification accuracy.** First-attempt 4AFC accuracy on the tone perception drill, measured on a **held-out talker the learner has never heard**.

- **Target: +15 percentage points** from first-session baseline after 8 drill sessions. Wang et al. 1999 achieved **+25 points on a novel talker** after eight 40-minute sessions; our sessions are far shorter, so +15 is deliberately conservative. **[FACT — the Wang figure; [ASSUMPTION] — our target.]**
- Novel-talker specifically, because Wang et al. showed generalisation is driven by talker variability. Same-talker gains would be memorisation of clips.
- **This is the claim no competitor can make.** It is out-of-sample with respect to our own scheduler, which makes it the most credible number in this document.

### 9.4 Retention

| Metric | Definition | Target (day 90) | Baseline |
|---|---|---|---|
| **D1** | Returns and completes ≥1 session on the next `day_key` | 55% | n/a **[ASSUMPTION]** |
| **D7** | ≥1 completed session in `day_key` 7 | 35% | n/a **[ASSUMPTION]** |
| **D30** | ≥1 completed session in `day_key` 30 | 22% | n/a **[ASSUMPTION]** |
| **Review-day density** | Completed review days ÷ days since signup, for D30 survivors | ≥ 0.70 | n/a |

D30 of 22% is aggressive for a language app and is set that high deliberately: our user is self-selected as committed, and we are refusing the streak mechanics that inflate this number elsewhere. If D30 lands below 12%, the no-streak bet (R5) is losing.

### 9.5 Activation

| Metric | Definition | Target |
|---|---|---|
| **Activation** | Completes a first session **and** has ≥5 words scheduled, within 24h of install | 45% **[ASSUMPTION]** |
| **The one-thing gate** | Median time from "unknown word" to "scheduled with audio, offline" | **< 5 s**, 0 text fields (§2) |
| **Catalogue hit rate** | % of word-adds satisfied from the bundled catalogue vs. requiring a fetch or a miss | ≥ 90% |

Catalogue hit rate is the direct test of the §2 bet. If it is low, learners want words we do not have and the zero-authoring promise breaks at the first interesting word.

### 9.6 Leading churn indicator

**Backlog incidence** — % of active learners whose due count exceeds **2× their trailing 7-day median completed**. Pedagogy §9: this moves weeks before retention does. **Target < 8%.** If the throttle works this should be near-zero for anyone who has not taken a break.

### 9.7 Guardrails (metrics we watch to catch ourselves cheating)

- **Median new words introduced per active week ≈ 56** (8 × 7). A spike means the slider is letting people over-commit and Tom is being manufactured.
- **Session completion rate ≥ 90%.** Sessions are 20 cards / 5 minutes; anything lower means the bound is wrong, not that learners are lazy.
- **Reviews lost to sync/storage failure: 0.** The BA is right that this is the worst failure the feature can have.
- **`LISTEN` share of total reviews ≥ 40%.** If learners are systematically skipping or failing listening cards into oblivion, our headline differentiator is decorative.

---

## 10. Risks

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| **R1** | **Audio.** Tatoeba audio licences are per-contributor and default to non-reusable outside Tatoeba **[FACT — [Tatoeba downloads](https://tatoeba.org/en/downloads)]**; Pleco's TTS cannot leave Pleco **[FACT]**. So `LISTEN` audio must be TTS or originated by us — and TTS may be too clean to train real perception. | **High** | Split the problem: TTS for word/sentence audio in `LISTEN` behind an explicit quality bar; **human multi-talker recording for the tone drill only**. The drill needs ~3 talkers × ~600 toned syllables ≈ 1,800 clips — a bounded studio job, not a 100k-word corpus. |
| **R2** | **CC-CEDICT is CC BY-SA 4.0** — commercial use permitted, but improvements must be shared alike **[FACT — [MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)]**. Our derived lexical database inherits share-alike. | Medium | Accept deliberately. Keep the lexical layer CC BY-SA and separable; keep authored sentences, audio and the tone-drill corpus proprietary and unmixed. **Legal review before v1.** The moat is the app, the audio and the drill — never the dictionary. |
| **R3** | **The zero-authoring bet is wrong** — learners' real need is mining words from their own reading, which is a non-goal (§5.4). | **High** | Catalogue hit rate (§9.5) is the early warning. Below 75% and the thesis is in trouble. |
| **R4** | **v1.1 slips past the 21-day `PRODUCE` gate**, leaving cohort 1 with locked cards and no tone-error data. | Medium | Gate day tracked as a release milestone on v1, not v1.1. |
| **R5** | **No streak** (§5.6) costs more retention than the honesty buys. | Medium | Deliberate bet. Kill criterion: D30 < 12%. We still have WDS-30 to argue that our retained users learn more. |
| **R6** | **Single-device v1** loses Mei's train-plus-desktop workflow. | Medium | Accepted. Encrypted log backup protects the asset; full sync is v1.1's first item. |
| **R7** | **FSRS defaults are fitted on general Anki collections**, and our cards are far more homogeneous — calibration may be off. | Medium | §9.2 detects it. Population parameter set at ~100 active users. |
| **R8** | Pricing (§8) is entirely unvalidated. | Medium | Test before launch, not after. |

---

## 11. Decisions made on thin evidence

Flagged for validation. Each has a kill criterion.

1. **Tone-drill-in-v1 ahead of the `PRODUCE` grader** (D2). Wang et al. is strong evidence that the *paradigm* works; it is not evidence that learners will voluntarily do it inside a vocabulary app. **Kill if:** <30% of active learners complete a second drill session.
2. **8 new words/day is right for our user, not just for the average.** Pedagogy's arithmetic is sound; the number is a judgement. **Kill if:** median learner overrides it upward in week 1 and the throttle then fires for >20% of them.
3. **D30 = 22% without a streak.** No comparable data point exists for an SRS-only Chinese app with no gamification. **Kill if:** <12%.
4. **Resume-until-day-boundary beats a 4-hour window** (OQ-9). Reasoned, not measured. Cheap to reverse.
5. **Max 3 presentations per card per session.** Invented to fit the 5-minute session. Awaiting `@sc-pedagogy`.
6. **2,000-word starter catalogue is enough.** At 8 words/day it covers 250 days — the whole v1 measurement window — but only if learners want *those* words. Same evidence as R3.
7. **The activation definition (session + 5 words in 24h) predicts retention.** Standard-shaped, unvalidated here. Re-derive from cohort 1 rather than defending it.
8. **Pricing** (§8) in full.

---

## 12. Dependencies

- **`@sc-tech-lead`** — ratify OQ-8 (client-authoritative); reset all NFR numbers; design the offline audio cache (OQ-12); size the review-log storage; own the undo compensation semantics (OQ-11); **give real effort numbers for §9 of the backlog** — mine are placeholders.
- **`@sc-pedagogy`** — OQ-3 and OQ-4 are formally closed by this document but OQ-4 remains open on their side; confirm the 3-presentations-per-session bound; specify the tone-drill trigger threshold and the population tone-confusion prior used to seed it before per-user matrices exist.
- **`@sc-design`** — the minutes-not-counts UI is a design problem before it is an engineering one (C1, C2); NFR-5 accessibility; the two empty states (AC 4-1 vs 4-3); the new-words slider with projected minutes (D3).
- **Legal** — CC-CEDICT share-alike (R2), Tatoeba attribution, TTS licensing for redistributable audio.
- **Content/audio production** — 2,000-word catalogue; ~1,800 multi-talker tone-drill clips (R1).
