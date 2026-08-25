# The Daily Review Session — Pedagogy Positions

**Owner:** Pedagogy & Learning Science
**Status:** Recommendations for foundational decisions. Several of these become effectively irreversible once user review history exists — flagged inline.
**Date:** 2026-08-25

## How to read this

Every claim is labelled:

- **[E]** — established research, cited.
- **[P]** — common practice in the field (Anki/SuperMemo/FSRS community, CFL teaching practice). Widely done, not experimentally settled.
- **[J]** — my judgement. Argued, not proven. Disagree with these first.

---

## Decision summary

| # | Decision | Position | Confidence | Reversible after launch? |
|---|---|---|---|---|
| 1 | Scheduler | **FSRS-6**, desired retention 0.90 | High | Yes — *if* you log raw reviews (§7) |
| 2 | Card types | **Separate cards, separate schedules**, one shared word entity | High | **No.** Split-later loses per-modality history |
| 3 | Grading | **Two buttons (Again / Good)**; auto-grade typed cards; log 4-value rating internally | Medium-high | Yes |
| 4 | Tone | **Part of the answer, always graded, wrong tone = Again**; separate perception drill, not a separate SRS card | High | Partly — depends on storing pinyin structurally |
| 5 | Daily load | 8 new **words**/day; no hard review cap; **load-based new-card throttle** | Medium-high | Yes |
| 6 | Context | Front = word in isolation. Back = always a sentence. Promote to cloze at high stability | Medium | Yes |

---

## 1. Scheduling algorithm

### Position: FSRS-6, desired retention 0.90, shipped with default parameters and personalised later.

Not SM-2. Not a Leitner box.

**The evidence [E].** The open-source SRS benchmark evaluates 30+ schedulers on 10,000 Anki collections and ~727M reviews (349.9M reviews after filtering, excluding same-day reviews). Ranked by log loss (calibration of predicted recall probability — lower is better):

| Algorithm | Params | Log Loss ↓ | RMSE(bins) ↓ | AUC ↑ |
|---|---|---|---|---|
| FSRS-7 recency | 35 | 0.3414 | 0.0627 | 0.7097 |
| FSRS-6 | 21 | 0.3460 | 0.0653 | 0.7034 |
| **FSRS-7, default params (no user data)** | 0 | **0.3629** | **0.0910** | 0.6944 |
| FSRS v3 | 13 | 0.4364 | 0.1097 | 0.6605 |
| HLR (Duolingo's half-life regression) | 3 | 0.4694 | 0.1275 | 0.6369 |
| FSRS v1 | 7 | 0.4913 | 0.1316 | 0.6295 |
| Ebisu v2 | 0 | 0.4989 | 0.1627 | 0.6051 |
| AVG (constant baseline) | 0 | 0.3945 | 0.1034 | 0.4997 |

Source: [open-spaced-repetition/srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark).

Two things in that table matter more than the ranking:

1. **FSRS with *default* parameters and zero user history (log loss 0.3629, RMSE 0.0910) already beats every classical formula-based scheduler in the benchmark**, and beats the constant-retention baseline. This kills the usual objection to FSRS for a greenfield product — "we have no data to fit it". You do not need data. You ship the published defaults and optimise per user later, gaining roughly 0.017 log loss and cutting RMSE by ~30% when you do.
2. In the separate SuperMemo comparison over 687,662 repetitions from 19 SuperMemo users, FSRS-6 scores 0.0287 on SuperMemo's own Universal Metric against **SM-17's 0.0435** ([fsrs-vs-sm17](https://github.com/open-spaced-repetition/fsrs-vs-sm17)). SM-17 is SuperMemo's modern algorithm. SM-2 is its 1987 ancestor and is not even carried in the current benchmark's headline table.

**Why SM-2 is not a "simpler good-enough" option [J].** SM-2 has no probabilistic memory model. It adjusts an ease factor by a heuristic and multiplies. Its structural defect for a product is that **it cannot express a retention target.** There is no dial that means "schedule me so I recall 90% of due cards". So you cannot offer light/standard/thorough study modes, you cannot trade workload against retention, and you cannot answer "how many reviews will this learner have in 90 days?" — which you need for §5 and for onboarding promises. SM-2 also has the well-known "ease hell" failure: repeated lapses drive the ease factor to its floor and the card thrashes at short intervals forever. Chinese vocabulary produces exactly this population of near-homophone, visually confusable leeches.

**Why not Leitner [J].** A Leitner box is a great *UI metaphor* and a terrible scheduler — it has no per-item memory model at all, so a word you have known for two years and a word you learned yesterday sit in the same box on the same interval. If the team wants Leitner's legibility ("this word is in box 4"), derive a display bucket from FSRS stability. Keep the metaphor, not the algorithm.

### Concrete parameters

```
scheduler:            FSRS-6            # via py-fsrs / fsrs-rs / ts-fsrs, same 21 weights
desired_retention:    0.90              # exposed to users as "Standard"; range 0.85–0.92
                                        # 0.85 = "Light", 0.92 = "Thorough". Never expose the raw number.
parameters:           <21 published FSRS-6 defaults from py-fsrs>
learning_steps:       ["1m", "10m"]     # FSRS-5+ models same-day reviews; do not add more steps
relearning_steps:     ["10m"]
maximum_interval:     730 days          # vocabulary decays; a 10-year interval is a lie in a language app [J]
enable_fuzz:          true              # ±5% jitter, prevents cohort pile-ups on one calendar day
leech_threshold:      6 lapses          # → route to re-teach flow, do NOT auto-suspend (§5)
```

**Personalisation schedule [P]:**
- 0 – 400 reviews: published FSRS-6 defaults.
- 400 – 2,000 reviews: a **Sheng Ci population parameter set**, fitted on your own aggregate data once you have ~100 active users. This will beat the generic Anki-derived defaults for your card types, because your cards are more homogeneous than a general Anki collection.
- 2,000+ reviews: per-user optimisation, re-run monthly, **per card type** (§2). Recognition and production cards have genuinely different stability dynamics; one parameter set for both averages them into a set that is wrong for each.

### What it costs to change later

**Almost nothing — provided you log raw reviews.** This is the important part and it is not about the algorithm.

FSRS's optimiser trains on review *history*, not on scheduler state. If you record every review as an immutable event with enough fields, you can swap FSRS-6 → FSRS-7 → whatever wins the benchmark in 2028, **and retroactively refit every existing user's parameters as if the new algorithm had been running since day one.** If you record only `next_due_date` and a mutable `ease` column, you have thrown that away permanently.

So the irreversible decision here is the **review log schema**, not the algorithm. See §7.

Cost of migrating scheduler *with* logs: one backfill job, a few hours of compute. Cost *without* logs: every user restarts from scratch. Treat the log as the product's most valuable asset.

---

## 2. Card types

### Position: recognition, production, and listening are **separate cards with separate FSRS state**, hanging off one shared word entity. Decide this now; it does not survive being deferred.

**The asymmetry of regret [J], and it is the whole argument.** Merging three cards into one later is trivial — you pick a schedule and discard two. Splitting one card into three later is *not*, because an aggregate grade contains no information about which modality failed. Every user who studied before the split restarts their production and listening schedules from zero. There is no recovery. One-card-per-word is a one-way door; three-cards-per-word is not.

**The evidence that they are genuinely different knowledge [E].**

- Webb (2005), *Studies in SLA* 27(1):33–52, tested five aspects of word knowledge across receptive and productive tasks and found the tasks train what they test: receptive tasks produced greater gains on receptive measures, productive tasks on productive measures. When time on task was held constant the receptive task won; when tasks were allowed their natural duration the productive task won. Either way the two knowledge types dissociate. [ERIC EJ777295](https://eric.ed.gov/?id=EJ777295)
- For Chinese specifically, the gap is enormous. In an HSK study of **74,362 CSL learners**, mean reading proficiency was 27.76/50 (55.5%) while mean character writing was 6.52/16 (40.8%) — and this is on tests calibrated to the same learners. Writing predicted reading (they are related, not independent), but they are nowhere near the same level of mastery in the same head at the same time. [Frontiers in Psychology 12:779190](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.779190/full)
- Listening is a third, separate deficit and the one most often skipped. Advanced L2 Mandarin learners identified tone-mismatched targets at **69.1%** accuracy versus **88.0%** for vowel-mismatched targets — a 19-point gap, in the opposite direction from native speakers. Restricted to words the learners knew confidently and correctly, tone was still only 80% vs 93% for vowels. [Frontiers in Communication 6:689423](https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2021.689423/full) A learner who only ever sees hanzi on screen can pass every card in your app and not recognise the same word spoken aloud.

### Data model

```
word (lexeme)
  id
  simplified, traditional
  pinyin: [{ initial, final, citation_tone }]   # structured, not a display string — see §7
  senses: [{ gloss, pos, measure_word? }]
  frequency_rank, hsk3_level
  audio_ref

card
  id
  word_id            -> word
  card_type          enum: RECOGNIZE | LISTEN | PRODUCE | (later: WRITE, CLOZE)
  fsrs_state         { stability, difficulty, due, last_review, state, step }
  # one independent FSRS state per row. Never a shared schedule.
```

### Card types at launch

| Type | Front | Back | Ship at launch? |
|---|---|---|---|
| `RECOGNIZE` | hanzi alone, **no pinyin** | gloss + pinyin + audio + example sentence + measure word | Yes |
| `LISTEN` | audio only | hanzi + gloss + pinyin | **Yes** — this is the one teams cut, and it is the one the evidence above most supports |
| `PRODUCE` | English gloss + POS/measure-word hint + Chinese cloze sentence with the target blanked | hanzi + pinyin + audio | Yes |
| `WRITE` | gloss → handwrite the character | stroke animation | Later, opt-in. Very high cost per item |
| `CLOZE` | novel sentence, target blanked | — | Later; used as the *maintenance* card (§6) |

### Two rules that are easy to get wrong

**Gate production behind recognition [P][J].** Do not introduce all three cards for a word on the same day. Introduce `RECOGNIZE` and `LISTEN` together; unlock `PRODUCE` only when the recognition card has `stability >= 21 days` and at least 3 successful reviews. Receptive knowledge normally precedes productive knowledge, and asking for production before the form is recognisable manufactures lapses that pollute your difficulty estimates.

**Bury siblings [P].** Never show two cards of the same word within the same session — enforce a minimum 1-day gap between sibling reviews. Otherwise the second card is answered out of working memory, the grade is not a memory measurement, and FSRS learns from a corrupted signal. This is a real bug that will silently inflate your stability estimates and it is nearly invisible in QA.

---

## 3. Grading scale

### Position: two buttons — **Again** and **Good**. Store FSRS's 4-value rating internally. Auto-grade every typed card. Ship the 4-button UI as an off-by-default advanced setting, never as the default. No confidence slider.

**What the evidence actually supports [P], honestly labelled.** This is weaker evidence than §1 and §2, and I will not pretend otherwise. There is no controlled trial of 2-button vs 4-button grading in the FSRS benchmark. What exists:

- The FSRS FAQ position, echoed across the Anki forums, is that **"in some cases, FSRS may even be more accurate if you only use Again and Good"** — because grading consistency matters more than grading granularity, and most users cannot apply "Hard" vs "Good" consistently across months. ([Anki Forums discussion](https://forums.ankiweb.net/t/does-using-all-4-answer-buttons-make-fsrs-more-accurate/70312))
- FSRS's own rating scale is discrete and 4-valued: Again(1), Hard(2), Good(3), Easy(4). ([py-fsrs](https://github.com/open-spaced-repetition/py-fsrs))

So the four-button case is not "the algorithm needs four values" — the algorithm is well-calibrated on two of them. The four-button case is "more signal is better", and it is defeated by three things:

1. **Hindsight bias.** The self-grade is a metacognitive judgement made *after* the answer is revealed, which is precisely the moment when people are worst at judging what they knew a second earlier.
2. **Decision cost.** At ~150 reviews/day (§5) a 4-way choice is 150 extra decisions daily. Decision friction is a churn driver, and churn destroys more retention than a slightly better interval ever recovers.
3. **Drift.** A user's private meaning of "Hard" in month 6 is not their meaning in month 1. Binary outcomes do not drift.

**Reject the confidence slider outright [J].** It is worse than either option. No scheduler in the benchmark consumes a continuous confidence value, so you would have to invent a mapping down to FSRS's discrete ratings — throwing away exactly the resolution you added the slider to capture, while inheriting all of its noise. Continuous self-report is noisier than binary outcome, slower to operate, and impossible to auto-grade. It looks like more information and is less.

### Concrete rules

```
RECOGNIZE / LISTEN (self-graded):
    "Again" -> rating 1
    "Good"  -> rating 3
    Advanced setting (default OFF) adds "Hard" -> 2, "Easy" -> 4.

PRODUCE / CLOZE (typed — auto-graded, no buttons at all):
    exact match (hanzi or toned pinyin)            -> rating 3
    correct segments, wrong tone                   -> rating 1   + log error_type=TONE   (§4)
    correct hanzi, typo within edit distance 1     -> rating 3   + show correction, no penalty
    wrong / blank / "I don't know"                 -> rating 1
    manual override always available ("I actually knew this")
```

**Log richly even though you use two buttons [J].** Record on every review: `rating`, `latency_ms`, `answer_text`, `error_type`, `card_type`, `session_position`, `was_typed`. Grading UI is one of the few decisions here that stays reversible — but only if the underlying data would support a richer grader. With latency and answer text logged, you can later train a model-based grader (fast + correct → treat as Easy; slow + correct → treat as Hard) without ever asking the user, and you can backfill it over all historical reviews. That is strictly better than asking.

---

## 4. Tone handling

### Position: tone is part of the card's answer and is always graded. Correct hanzi with wrong tone is a **failure (rating 1)**, not a partial credit. Tone is *diagnosed* separately — a per-user tone-confusion matrix driving a separate perception drill — but it is not a separate SRS card.

### The failure mode if this is got wrong

This is the most consequential item in this document and the one where the team's likely default is most likely to be wrong.

The tempting default is generosity: the learner typed `mai` for 买 mǎi, they clearly know the word, give them the pass. **Do not do this.** If wrong-tone counts as a pass, your spaced repetition system will schedule that card at expanding intervals, and at each of those reviews the learner will rehearse and re-consolidate *the wrong tone*, with your app's explicit approval. You will have built a machine that spaces, strengthens, and certifies fossilised tone errors. That is worse than not drilling tone at all, because the learner leaves believing they know the word.

The evidence says this is not a hypothetical. In the Frontiers 2021 picture-to-word matching study, advanced L2 learners accepted tone-mismatched words at 69.1% accuracy against 88.0% for vowel mismatches — they were about **2.6× more likely to wrongly accept a tone mismatch than a vowel mismatch**, and native speakers showed the opposite pattern. Critically, **explicit tone knowledge explained only about one third of the tone errors**: learners who could *state* the correct tone still failed to use it in real-time recognition. Tone representations in the L2 lexicon are fuzzy by default and stay fuzzy at advanced levels unless something forces them to sharpen. Your review loop is that something, or nothing is.

### Concrete rules

**Storage.** Store pinyin structurally — `[{initial, final, citation_tone}]` per syllable — never as a display string like `"nǐhǎo"`. And store **citation tone separately from surface tone**. This is a schema decision with no cheap migration once history exists: from a display string you cannot compute which tone pairs a given user confuses, so you cannot build the diagnostic below, ever.

**Input.** Production cards require tone-marked input: tone numbers (`ni3hao3`) or diacritics (`nǐhǎo`), user's choice, both accepted. **Toneless input is a failure, not a prompt to try again** — an "oops, add the tone" retry teaches the learner that tone is an afterthought.

**Grading.**

```
segments ✓ tone ✓  -> rating 3, pass
segments ✓ tone ✗  -> rating 1, FAIL, and log:
                        error_type = TONE
                        expected_tone, given_tone, syllable_index
                        # feedback shows the contrast, plays both, does not scold
segments ✗         -> rating 1, error_type = SEGMENT
```

**Sandhi — the one place to be lenient [E][P].** Grade against the **citation** tone in isolation, and accept the sandhi form in sentence context. Do not fail a learner for 你好 as `ní hǎo` (third-tone sandhi), or for 不 as `bú` before a fourth tone, or for 一 as `yì`/`yí`. Failing correct sandhi is the second-most-common tone bug in language apps and it punishes exactly the learners who have internalised the rule.

**Do not create a per-word tone card [J].** Tone is only meaningful attached to a syllable; a standalone "what tone is 买?" card doubles your deck to drill a fact that the production card already tests, and it trains explicit tone knowledge — the kind that the Frontiers data shows accounts for only a third of real errors.

**Instead: diagnose and drill separately.** Aggregate `error_type=TONE` events into a per-user 4×4 tone-confusion matrix (T2/T3 confusion will dominate; it always does). When a cell crosses a threshold, schedule a **high-variability perception drill** on its own independent schedule: minimal-pair audio identification (4AFC), multiple native talkers, varied phonetic contexts, immediate corrective feedback.

This is well-evidenced. Wang, Spence, Jongman & Sereno (1999, *JASA* 106(6):3649–58) trained American listeners with exactly this paradigm — eight 40-minute sessions over two weeks — and moved tone identification from **69% to 90%** (+21 points). It generalised: +18 points on novel stimuli from a trained talker, **+25 points on novel stimuli from a new talker**. And it held: the 21-point gain was still present at **six-month follow-up**, in participants with no Mandarin exposure for three months prior. [Wang et al. 1999 (PDF)](https://kuppl.ku.edu/sites/kuppl/files/documents/publications/Wang_Spence_Jongman_Sereno_training_JASA_1999.pdf); transfer to production in [Wang, Jongman & Sereno 2003, *JASA* 113(2):1033–43](https://kuppl.ku.edu/sites/kuppl/files/documents/publications/Wang_Jongman_Sereno_training_production_JASA_2003.pdf).

Multiple native talkers is not a nice-to-have. The generalisation result is *driven* by the variability — single-talker training produces gains that do not transfer.

**Also: do not put pinyin on the front of a recognition card [P][J].** If pinyin is visible next to the hanzi, the card is a pinyin-reading card, and the learner will read the pinyin every time. Pinyin belongs on the answer side, always.

---

## 5. Daily load, and the backlog death spiral

### Position: 8 new **words**/day by default. No hard review cap. A **load-based new-card throttle** is the mechanism that prevents the spiral — and it is cheap.

### The arithmetic the team needs

At desired retention 0.90, a card's intervals grow roughly 1 → 3 → 8 → 20 → 50 → 130 → 330 days, so it accrues about **7 successful reviews in its first year, plus ~1–2 lapse-driven extras ≈ 9–10 reviews/card/year**. At steady state, daily review count converges to:

```
reviews/day  ≈  new_cards/day  ×  (cumulative reviews per card over the elapsed period)
             ≈  new_cards/day  ×  ~9–10     (after roughly one year)
```

This is the well-known "reviews ≈ 10× new cards" rule of thumb, and it is the single most important number in this document because **new-card limits are the only lever that controls it, and learners set them once, at signup, before they understand what they are agreeing to.**

Worked, at ~6 s/card:

| New **words**/day | Card types | New cards/day | Steady-state reviews/day | Minutes/day |
|---|---|---|---|---|
| 5 | 2 | 10 | ~95 | ~10 |
| **8** | **2** | **16** | **~150** | **~15** |
| 8 | 3 (with LISTEN) | 24 | ~230 | ~23 |
| 20 | 2 | 40 | ~380 | ~38 |

**Flag: a "20 new cards/day" default is copied from Anki and is wrong here [J].** Anki's default is 20 *cards*, and Anki users mostly study one card per note. Sheng Ci generates 2–3 cards per word. A user who sets "20 new words a day" because it sounds ambitious is signing up for **380–570 reviews/day within a year** — roughly 40–60 minutes daily, forever. They will not do it. They will fall behind in week 6, open the app to a five-figure backlog, and delete it. Default to **8 words/day**, and when the user drags the slider up, show them the projected steady-state minutes/day *at that setting* before they commit. That single piece of honesty will retain more learners than any streak mechanic.

### Concrete parameters

```
new_words_per_day_default:  8            # not 20. Shown as "≈15 min/day at steady state"
review_cap:                 none         # a hard cap that hides due cards is a debt trap (below)
session_size:               20 cards, or 5 minutes, with an explicit end
                                         # several short sessions/day > one long queue [J][P]
desired_retention:          0.90         # "Light" 0.85 cuts load ~30% for ~5pt retention
interleaving:               ON           # mix card types and words within a session; never
                                         # batch all-recognition then all-production [E]
```

### The anti-spiral mechanism

**Throttle new cards on current load, automatically. This is the whole fix.**

```
median_done = trailing 7-day median of reviews actually completed

if   due_today > 1.5 × median_done  ->  new_cards_today = 0
elif due_today > 1.0 × median_done  ->  new_cards_today = 50% of target
else                                ->  new_cards_today = target
```

The death spiral has one cause: new cards continue to be introduced while the learner is already behind, so the backlog is growing from both ends. Everything else — streak guilt, the intimidating due count, the all-or-nothing session — is aggravation. This throttle removes the cause, costs one query, and needs no user interaction. **Ship it in v1**, not as a later optimisation, because by the time you notice you need it you have already churned the cohort that would have told you.

**Why not a hard review cap [J].** A cap of "100 reviews/day" does not reduce the debt, it hides it. Cards stay due, the backlog accrues silently, and the day the user turns the cap off they are shown a wall. Throttle the *inflow*; never hide the outflow.

**Returning after a lapse.** When a learner comes back to a backlog:

- Never present the whole queue. Present a bounded session (60 cards / 15 min) with a visible finite end.
- **Order the backlog by descending retrievability** — do the cards you are *most* likely to still know first. [J] The churn event is failing forty cards in a row; a returning learner needs the first ten to be wins. The cards at the bottom of the retrievability list are the ones you will lose either way.
- Offer "reschedule my backlog" that **postpones due dates while preserving FSRS state** — never a "reset progress" button, which destroys the review history that is your most valuable asset (§7).
- Never display "847 cards due". Display "about 12 minutes today". [J]

**Leeches.** At 6 lapses, remove the card from the normal queue and route it to a **re-teach** flow — show the character's components, a mnemonic, the audio, a sentence, then reintroduce as new. Auto-suspending is the standard behaviour and it is wrong for vocabulary: it silently deletes the words the learner most needs, and they are usually high-frequency.

---

## 6. Isolated words vs context

### Position: the **front is the word in isolation. The back is always a sentence.** At high stability, promote the word to a sentence-cloze card and retire the isolated one.

**The tension, stated honestly [E].** Two literatures pull in opposite directions and it is worth being precise about what each says.

- Retrieval practice / the testing effect says: make the learner retrieve the item. Retrieval is the mechanism that produces durable memory.
- Contextual learning says: words learned in isolation are impoverished — no collocation, no register, no measure word, and in Chinese, no disambiguation of a polysemous single character.

Broek et al. (2022, *Cognitive Science* 46(4):e13135) put these head to head. Readers met novel foreign words in stories either in a **retrieval context** (the sentence required recalling the meaning: "She borrowed a *knyga*") or an **inference context** (the sentence gave it away: "She read a *knyga*"). In Experiment 1, without feedback or strong prior encoding, **the inference condition beat the retrieval condition**. In Experiment 2, with feedback and more extensive encoding, the two were equal. The authors' conclusion: retrieval's benefit is smaller during incidental, contextualised learning than during intentional exercises — when retrieval success is low, rich context wins. [PubMed 35436027](https://pubmed.ncbi.nlm.nih.gov/35436027/)

Read that carefully, because it is easy to over-read. It is a study of *incidental* learning during reading, and its result is that **a context which reveals the answer is not a retrieval — it is a different, weaker-for-SRS activity that happens to also work.**

That is exactly the trap for the review loop.

**Flag: putting the example sentence on the front of the recognition card is the likely default and it is wrong [J].** It looks better, it feels more communicative, and it silently destroys the card. A sentence that makes the word inferable converts a retrieval into an inference. Two consequences: you lose the testing effect on that item, and — worse — **the grade stops being a measurement of whether the word is known.** Every FSRS stability estimate downstream is then fitted to a signal that means "could guess from context", which corrupts scheduling for that user permanently. The algorithm is only as good as the honesty of the grade.

### Concrete card specifications

```
RECOGNIZE
  front:  hanzi, alone. No pinyin. No sentence. No image.
  back:   gloss · pinyin · audio · ONE canonical example sentence · measure word (nouns)

LISTEN
  front:  audio of the word alone for the first ~3 reviews;
          audio of the word inside a sentence thereafter        [J]
          (word-alone first forces tone perception with no contextual bailout — §4)
  back:   hanzi · gloss · pinyin · sentence transcript

PRODUCE
  front:  English gloss + POS / measure-word hint
          + a Chinese sentence with the target BLANKED
          (context that constrains the form without revealing it — still a retrieval)
  back:   hanzi · pinyin · audio · full sentence

CLOZE  (maintenance card, replaces RECOGNIZE once stability ≥ ~60 days)
  front:  a NOVEL sentence with the target blanked
  back:   full sentence + gloss
```

The promotion to cloze at high stability is the piece that resolves the tension [J]. Early on, the isolated word is the right prompt because retrieval success is low and you need a clean measurement. Once the form-meaning link is stable, the isolated card stops being informative — the learner passes it every time — and the useful difficulty moves to collocation and usage. That is a desirable difficulty in the technical sense: the accuracy dips, and that dip is the point.

**Chinese-specific reasons context is non-optional on the back [P]:** measure words are unguessable and must be stored and shown with every noun; single characters are heavily polysemous and a bare gloss teaches a false equivalence; and separable verbs (离合词 like 帮忙, 见面) are actively mis-taught by an isolated presentation, because the learner never sees that the two halves come apart.

---

## 7. What is actually irreversible

Rank the decisions in this document by migration cost, because the team's instinct will be to sequence by build cost, and those two orders are almost inverted.

**Expensive or impossible to change after there is review history:**

1. **Review-log schema.** Log every review as an immutable append-only event:
   ```
   review_log(id, user_id, card_id, card_type, reviewed_at_utc_ms,
              rating,              -- 1..4, FSRS scale, even if UI shows 2 buttons
              state,               -- learning / review / relearning
              elapsed_days,        -- since last review, computed at review time
              scheduled_days,      -- the interval this review was scheduled at
              stability_before, difficulty_before,
              latency_ms, answer_text, error_type, session_id, session_position,
              scheduler_version, params_version)
   ```
   Never mutate. Never delete on "reset progress" (tombstone instead). This table is what makes §1 reversible and what makes a better grader in §3 possible. Without it, nothing else in this document can be revisited.

2. **Card granularity (§2).** One-way door. Split now.

3. **Lexeme identity.** Do not key words on the hanzi string. Homographs with distinct pronunciations are **different words and must be different cards**: 行 xíng / háng, 长 cháng / zhǎng, 觉 jué / jiào, 重 zhòng / chóng, 差 chà / chā / chāi. Key on `(simplified, traditional, pinyin, sense_id)`. This bug is invisible in a seed deck and surfaces only after users have history against a conflated card — at which point you cannot untangle whose reviews belonged to which reading.

4. **Structured pinyin with citation tone stored separately (§4).** From a display string, the tone-confusion diagnostic is unrecoverable.

5. **Simplified/traditional as a per-word field, not a per-user global.** Learners cross over; a global setting forces a full re-learn.

**Cheap to change any time:** scheduler version, FSRS parameters, desired retention, new/review caps, session length, grading UI, card templates, whether sentences appear, throttle thresholds.

---

## 8. Defaults I expect the team to reach for, that are pedagogically wrong

| Likely default | Why it is wrong | The fix |
|---|---|---|
| One card per word, "we can split later" | Not splittable later without discarding per-modality history for every existing user | Three card types, day one (§2) |
| Ship recognition first, add listening "in v2" | Advanced learners are 2.6× worse at tone than vowel discrimination; hanzi-only study never touches this | `LISTEN` is a launch card type (§2, §4) |
| Wrong tone = partial credit / "close enough" | The SRS then spaces and reinforces the wrong tone with the app's endorsement — fossilisation at scale | Wrong tone = rating 1, plus a tone-error log entry (§4) |
| Pinyin displayed next to hanzi on the front | The learner reads the pinyin; the card stops testing hanzi | Pinyin on the back only (§4) |
| Example sentence on the front of the recognition card | Converts retrieval into inference; the grade stops measuring the word, corrupting FSRS estimates | Isolated on the front, sentence on the back (§6) |
| 20 new cards/day default (copied from Anki) | Anki's 20 is per *card*; at 2–3 cards/word this is 380–570 reviews/day at steady state | 8 new **words**/day, with projected minutes/day shown on the slider (§5) |
| Anki's four buttons because Anki has four buttons | FSRS is well-calibrated on Again/Good alone; the extra buttons buy inconsistent hindsight judgements at 150 decisions/day | Two buttons; log the 4-value rating internally (§3) |
| A confidence slider, because it sounds more nuanced | Must be discretised to feed FSRS anyway; noisier, slower, un-auto-gradeable | Two buttons + logged latency (§3) |
| SM-2 because it is simpler to implement | Cannot express a retention target, so no light/standard/thorough modes and no workload forecasting; plus "ease hell" on leeches | FSRS-6 with published defaults — no data needed (§1) |
| Hard review cap to protect the user | Hides debt rather than reducing it; the wall arrives later and larger | Throttle new-card inflow on current load (§5) |
| Failing a learner for correct third-tone sandhi | Punishes precisely the learners who internalised the rule | Grade citation tone in isolation, accept sandhi in context (§4) |
| Auto-suspend at the leech threshold | Silently deletes the highest-frequency words — the ones that matter most | Route to a re-teach flow (§5) |
| "847 cards due" on the home screen | The number itself is the churn trigger | "About 12 minutes today" (§5) |

---

## 9. What to instrument from day one

You cannot A/B any of this without these. All are cheap now and expensive to backfill.

- **True retention by card type** — pass rate on cards whose interval ≥ 21 days, segmented by `RECOGNIZE` / `LISTEN` / `PRODUCE`. Target 0.90 ± 0.03. If it lands materially off, your parameters are wrong before your pedagogy is.
- **Tone error rate as a share of all production failures**, plus the 4×4 confusion matrix. This is your headline pedagogical metric and no competitor reports it.
- **Backlog incidence** — % of active users whose due count exceeds 2× their 7-day median completed. This is your leading churn indicator; it moves weeks before retention does.
- **Recognition-to-production lag** — median days between a word's `RECOGNIZE` card reaching stability 21d and its `PRODUCE` card reaching the same. This quantifies the gap in §2 for your actual users, and it is publishable.
- **Session completion rate** by session length, to calibrate §5.

---

## References

- SRS Benchmark, 10,000 collections / ~727M reviews — https://github.com/open-spaced-repetition/srs-benchmark
- FSRS vs SM-17 (SuperMemo Universal Metric), 687,662 repetitions — https://github.com/open-spaced-repetition/fsrs-vs-sm17
- py-fsrs (FSRS-6 reference implementation, 21 parameters, default desired retention 0.9) — https://github.com/open-spaced-repetition/py-fsrs
- FSRS optimal retention analysis — https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention
- Expertium, "Understanding retention in FSRS" (desired vs true retention vs average retrievability) — https://expertium.github.io/Retention.html
- Anki Forums, "Does using all 4 answer buttons make FSRS more accurate?" — https://forums.ankiweb.net/t/does-using-all-4-answer-buttons-make-fsrs-more-accurate/70312
- Webb, S. (2005). Receptive and productive vocabulary learning: The effects of reading and writing on word knowledge. *Studies in Second Language Acquisition*, 27(1), 33–52 — https://eric.ed.gov/?id=EJ777295
- Guan et al. (2021). Relationships between L2 Chinese character writing and reading acquisition, HSK big data, n=74,362. *Frontiers in Psychology*, 12:779190 — https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2021.779190/full
- Advanced L2 learners of Mandarin show persistent deficits for lexical tone encoding. *Frontiers in Communication*, 6:689423 — https://www.frontiersin.org/journals/communication/articles/10.3389/fcomm.2021.689423/full
- Wang, Spence, Jongman & Sereno (1999). Training American listeners to perceive Mandarin tones. *JASA*, 106(6), 3649–58 — https://kuppl.ku.edu/sites/kuppl/files/documents/publications/Wang_Spence_Jongman_Sereno_training_JASA_1999.pdf
- Wang, Jongman & Sereno (2003). Acoustic and perceptual evaluation of Mandarin tone productions before and after training. *JASA*, 113(2), 1033–43 — https://kuppl.ku.edu/sites/kuppl/files/documents/publications/Wang_Jongman_Sereno_training_production_JASA_2003.pdf
- Broek, Takashima, Wever, Willems & Van Hell (2022). Vocabulary learning during reading: Benefits of contextual inferences versus retrieval opportunities. *Cognitive Science*, 46(4), e13135 — https://pubmed.ncbi.nlm.nih.gov/35436027/
- Settles & Meeder (2016). A trainable spaced repetition model for language learning (Duolingo HLR) — https://research.duolingo.com/papers/settles.acl16.pdf
