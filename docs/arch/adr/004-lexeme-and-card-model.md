# ADR 004 — Lexemes, cards, and structured pinyin

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Irreversible** for lexeme identity, card granularity, and the citation/surface tone split (pedagogy §7.2–7.5, backlog G2/G3/G4/G5 `GATE`). Everything downstream of identity — glosses, sentences, display forms — is cheap to change.

---

## Context

Pedagogy §7.3 states the trap precisely: *"Do not key words on the hanzi string… 行 xíng / háng, 长 cháng / zhǎng, 觉 jué / jiào, 重 zhòng / chóng, 差 chà / chā / chāi. Key on `(simplified, traditional, pinyin, sense_id)`. This bug is invisible in a seed deck and surfaces only after users have history against a conflated card — at which point you cannot untangle whose reviews belonged to which reading."*

And §7.4: structured pinyin with **citation tone stored separately from surface tone**, because from a display string the tone-confusion diagnostic (§4) is unrecoverable.

And §2: three card types with **independent FSRS state** hanging off one shared word entity, because splitting later discards per-modality history for every existing user.

## Decision

### 1. Identity: surrogate key, deterministic derivation, natural-key uniqueness

A pure natural key is wrong here — glosses get edited, traditional variants are a *set*, and a 4-tuple as a foreign key in every table is expensive. A pure surrogate key is also wrong — two devices adding the same catalogue word offline would mint two ids for one word, and v1.1's merge would see them as different words.

So: **a surrogate `lexeme_id`, derived deterministically for catalogue entries, plus a `UNIQUE` constraint on the normalised natural key.**

```
lexeme_id = UUIDv5(SHENGCI_LEXEME_NAMESPACE, natural_key_string)   -- catalogue entries
          = UUIDv7()                                               -- learner-created entries
natural_key_string = simplified '\x1f' traditional '\x1f' pinyin_key '\x1f' sense_ordinal
```

All three text components are **NFC-normalised before hashing** (ADR-007 — NFC rewrites some CJK Compatibility Ideographs, so normalising after hashing would mint two ids for one word). `pinyin_key` is canonical numbered **citation** pinyin, ASCII, lowercase, ü→`v`, syllables space-joined: `xing2`, `hang2`, `chang2`, `zhang3`, `nv3 hai2`.

Deterministic derivation means the same catalogue word gets the same id on every device with no coordination, which is what makes offline word-add mergeable in v1.1.

```sql
CREATE TABLE lexeme (
  lexeme_id       BLOB    NOT NULL PRIMARY KEY,
  simplified      TEXT    NOT NULL,        -- NFC
  traditional     TEXT    NOT NULL,        -- NFC; == simplified when unified
  pinyin_key      TEXT    NOT NULL,        -- canonical numbered CITATION pinyin, ASCII
  sense_ordinal   INTEGER NOT NULL,        -- 1-based, stable forever within its group
  pinyin_display  TEXT    NOT NULL,        -- toned diacritics, NFC. DISPLAY ONLY, never parsed
  pinyin_search_u TEXT    NOT NULL,        -- tone-stripped, ü→u  ('nuhai')  -- what QWERTY users type
  pinyin_search_v TEXT    NOT NULL,        -- tone-stripped, ü→v  ('nvhai')  -- Pleco/Wubi habit
  pos             TEXT,
  frequency_rank  INTEGER,
  hsk3_level      INTEGER,
  is_separable    INTEGER NOT NULL DEFAULT 0,   -- 离合词: 帮忙, 见面 (pedagogy §6)
  source          TEXT    NOT NULL,        -- 'cc-cedict' | 'shengci' | 'learner'
  licence         TEXT    NOT NULL,        -- 'CC-BY-SA-4.0' | 'proprietary'
  catalogue_version INTEGER,
  UNIQUE (simplified, traditional, pinyin_key, sense_ordinal)
);
CREATE INDEX ix_lex_search_u ON lexeme(pinyin_search_u);
CREATE INDEX ix_lex_search_v ON lexeme(pinyin_search_v);
CREATE INDEX ix_lex_simp     ON lexeme(simplified);
CREATE INDEX ix_lex_trad     ON lexeme(traditional);
```

`source` and `licence` **per row** are not bureaucracy — they are how PRD R2 ("keep the lexical layer CC BY-SA and separable; keep authored sentences, audio and the tone-drill corpus proprietary and unmixed") becomes enforceable with a `WHERE` clause instead of an argument with a lawyer. The same two columns are on `gloss`, `sentence`, and `audio_asset`.

### 2. Simplified ↔ traditional is many-to-many, stored, never computed

`发` ← {`發`, `髮`}; `乾` → {`干`, `乾`}. There is **no runtime conversion function anywhere in the codebase** — not OpenCC, not a lookup table applied at display time. The display toggle (PRD §5.12: simplified-primary with a per-word traditional field) selects a stored column. Conversion at display time is the bug that makes 头发 and 出发 render with the same character.

```sql
CREATE TABLE lexeme_variant (
  lexeme_id BLOB NOT NULL,
  script    INTEGER NOT NULL,        -- 1 SIMPLIFIED 2 TRADITIONAL
  form      TEXT    NOT NULL,        -- NFC
  region    TEXT,                    -- 'TW' | 'HK' | NULL  (臺/台)
  is_primary INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (lexeme_id, script, form)
) WITHOUT ROWID;
```

Per-word field, not a per-user global (pedagogy §7.5): a learner who crosses over does not re-learn.

### 3. Structured pinyin, citation and surface separated

```sql
CREATE TABLE pinyin_syllable (
  lexeme_id     BLOB    NOT NULL,
  idx           INTEGER NOT NULL,     -- 0-based
  initial       TEXT    NOT NULL,     -- '' for zero-initial (ān); 'b','zh','y','w', …
  final         TEXT    NOT NULL,     -- 'a','ian','üe'  — ü stored as U+00FC, NFC
  citation_tone INTEGER NOT NULL,     -- 1..4; 5 = neutral; 0 = unspecified
  surface_tone  INTEGER,              -- realisation of THIS syllable in THIS lexeme said in
                                      -- isolation, after obligatory sandhi. NULL = same as citation.
  erhua         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (lexeme_id, idx)
) WITHOUT ROWID;
```

**What "surface tone" means here, precisely.** Sandhi is contextual, so a surface tone is a property of a syllable *in an utterance*, not of a lexeme in the abstract. This column captures only the realisation **within this lexeme spoken in isolation** — which covers the cases that matter for grading a single-word answer: 你好 `ni3 hao3` → surface `2 3`; 不是 `bu4 shi4` → surface `2 4`; 一个 `yi1 ge4` → surface `2 4`. Sentence-level sandhi belongs on `sentence`, not here.

This is exactly what pedagogy §4 needs. The grader grades **citation tone in isolation** and **accepts the surface form in sentence context**, so it must have both, from the schema, on day one. A display string cannot supply either.

**The tone-confusion diagnostic** (pedagogy §4, PRD §9.3) needs `(expected_tone, given_tone, syllable_index)` per error, which is `pinyin_syllable.citation_tone` at `idx` against the parsed input. That is only computable because the tones are columns.

The `pinyin_display` string is **generated** from these rows and **never parsed**. Round-trip property test: for all 410 base syllables × 5 tones, `parse(render(s)) == s`.

### 4. Cards: one row per (lexeme, card_type), independent FSRS state

```sql
CREATE TABLE card (
  card_id        BLOB    NOT NULL PRIMARY KEY,   -- UUIDv5(CARD_NS, lexeme_id || card_type)
  lexeme_id      BLOB    NOT NULL,
  card_type      INTEGER NOT NULL,               -- 1 RECOGNIZE 2 LISTEN 3 PRODUCE 4 WRITE 5 CLOZE
  status         INTEGER NOT NULL,               -- 0 LOCKED 1 ACTIVE 2 PARKED 3 RETIRED
  -- materialised FSRS state: a CACHE of the fold over review_log (ADR-003). Never authoritative.
  fsrs_state     INTEGER NOT NULL,               -- 0 NEW 1 LEARNING 2 REVIEW 3 RELEARNING
  stability      REAL,                           -- quantised 1e-4
  difficulty     REAL,                           -- quantised 1e-4
  due_at_ms      INTEGER NOT NULL,
  last_review_ms INTEGER,
  reps           INTEGER NOT NULL DEFAULT 0,
  lapses         INTEGER NOT NULL DEFAULT 0,
  learning_step  INTEGER,
  params_id      BLOB    NOT NULL,
  last_event_id  BLOB,                           -- the event this state was folded through
  replay_blocked INTEGER NOT NULL DEFAULT 0,     -- set on unknown event kind (ADR-003 §evolution)
  UNIQUE (lexeme_id, card_type)
);
```

`card_id` is derived, so the same (word, type) pair gets the same id on two offline devices — same reason as `lexeme_id`.

**All three card rows are created at word-add**, in one transaction, each with a `CARD_CREATED` event. `PRODUCE` is created with `status = LOCKED` and real initialised FSRS state (PRD D1). It unlocks via a `CARD_STATUS` event when `RECOGNIZE` reaches `stability >= 21 days` and `reps >= 3` (pedagogy §2). No history is lost and the one-way door stays open, exactly as the PRD requires.

#### The one hot index

```sql
CREATE INDEX ix_card_queue
  ON card(status, due_at_ms, card_id, lexeme_id, stability, last_review_ms, card_type);
```

Everything the queue builder needs in phase 1 is *in the index key*, so phase 1 is an index-only scan and never touches the table. Size at 20,000 cards: ~1.1 MB. See §6.

```sql
CREATE TABLE lexeme_state (            -- denormalised, updated in the grade transaction
  lexeme_id          BLOB NOT NULL PRIMARY KEY,
  last_any_review_ms INTEGER,          -- sibling burial in O(1), no log scan (pedagogy §2)
  active_card_count  INTEGER NOT NULL,
  produce_unlocked_at_ms INTEGER
) WITHOUT ROWID;
```

### 5. `user_lexeme_snapshot` — a learner's cards are self-contained

On word-add, the lexeme's full presentation payload (glosses, structured pinyin, measure word, canonical sentence ids, audio asset ids) is **copied** from the read-only catalogue DB into `user.db`.

Three reasons, and the third is the important one:

1. Cross-database foreign keys do not exist in SQLite, so a card referencing only `catalogue.lexeme` is a dangling reference the moment the catalogue is swapped (ADR-002, ADR-008).
2. A catalogue downgrade or a failed update cannot break a learner's deck.
3. **A catalogue edit must not silently change what the learner has been studying.** If we fix a gloss or swap an example sentence in catalogue v7, every existing review of that card was of the *old* content. Leaving the card pointed at live catalogue rows means the review log describes reviews of a stimulus that no longer exists. Snapshotting makes the log honest. Changes are offered as an explicit, logged "this word was updated" action, never applied silently.

Cost: ~600 B × 2,000 words ≈ **1.2 MB**. Trivial.

### 6. The catalogue-publishing invariants

These are the rules that keep identity stable across catalogue releases. Violating any one of them silently reattaches a learner's history to the wrong word — the worst failure available to this schema, and one that produces no error.

1. **`sense_ordinal` is never renumbered.** A retired sense is tombstoned (`retired_in_version`), never reused, never backfilled over.
2. **A lexeme's `(simplified, traditional, pinyin_key, sense_ordinal)` never changes.** Correcting a wrong pinyin means *retiring* the lexeme and *adding* a new one, plus an explicit migration event for any learner holding it.
3. **NFC normalisation is applied before `lexeme_id` derivation**, with the Unicode version pinned and recorded in the catalogue header.
4. The catalogue build **fails** if any two rows derive the same `lexeme_id`, or if any row's `pinyin_key` fails the syllable-inventory parser, or if any character falls outside the whitelisted BMP CJK blocks (ADR-007 §4).

## Consequences

**Good**
- 行 xíng and 行 háng are different lexemes, different cards, different FSRS state, from day one and forever.
- The tone-confusion matrix (PRD §9.3, the differentiator metric) is computable, because the tones are columns and not glyphs.
- The CC BY-SA boundary (PRD R2) is a `WHERE licence = 'CC-BY-SA-4.0'` away from being an auditable export.
- Deterministic ids mean v1.1's merge has nothing to reconcile at the entity level.

**Bad / accepted**
- Sense-splitting is now a **content** problem, applied 2,000 times by a person who reads Chinese. This is the real cost of G2 and it lives in P11, not in G2. See `overview.md` §8.
- Snapshotting duplicates ~1.2 MB and means content fixes need an explicit update flow (~0.5 person-weeks) rather than being free.
- Three cards per word means the catalogue's 2,000 words are 6,000 card rows and the deck feels bigger than the learner's mental model. PRD's "controls denominated in words, scheduler in cards, never a raw card count" handles this at the surface.
