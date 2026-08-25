# ADR 007 — Unicode: NFC at the boundary, grapheme-safe everywhere, no SIP font in v1

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** The **normalisation-before-identity rule is irreversible** (it feeds `lexeme_id` derivation, ADR-004). The code-level rules are cheap to adopt now and expensive to retrofit. The font decision is fully reversible — it is one asset and one fallback chain.

---

## Context

NFR-6 requires correct rendering of simplified and traditional characters, tone-marked pinyin (`lǜ`, `ǘ`), and rare/extension-B CJK glyphs, with a declared font fallback chain. Beyond rendering, three classes of bug are waiting:

- **Beyond-BMP hanzi.** CJK Extension B (U+20000–U+2A6DF) onward live in the Supplementary Ideographic Plane; Extension G lives in Plane 3. In JavaScript these are surrogate pairs, so `s.length`, `s[i]`, `s.split('')`, `s.substring()` and `for (let i = 0; i < s.length; i++)` all cut characters in half.
- **Normalisation.** The same visible text can have several encodings. If two encodings of one word reach `lexeme_id` derivation, we mint two ids for one word and split a learner's history — the exact failure ADR-004 exists to prevent.
- **Pinyin diacritics.** Some are precomposed, some are not, and the difference is invisible.

## Decision

### 1. NFC once, at the boundary

Every string entering the system — catalogue import, learner input, sync payload, deep-link, clipboard paste — is normalised to **NFC exactly once, at the boundary**. Everything inside assumes NFC. We never normalise on comparison; normalising at compare time is the pattern that hides an un-normalised write until the day someone adds an index.

`meta.unicode_version` and `meta.norm_form` are recorded in both `user.db` and the catalogue header, so a future ICU/Unicode change is *detectable* rather than a silent identity drift.

**Two facts about NFC that must be known by anyone touching this code:**

- **NFC does not guarantee one code point per grapheme.** `ǘ` (U+01D8), `ǚ` (U+01DA), `ǹ` (U+01F9) and `ḿ` (U+1E3F) are precomposed and survive NFC as single code points. But `ê̄` and `ê̌` (used for the interjections 欸 / 诶) and `m̄` / `m̀` have **no precomposed form** and remain base + combining mark after NFC. Therefore **any per-character logic over a pinyin display string is wrong**. This is precisely why ADR-004 stores pinyin structurally and *generates* the display string, never parsing it back.
- **NFC rewrites some hanzi.** Most CJK Compatibility Ideographs (U+F900–U+FA6D and part of U+2F800–U+2FA1D) have singleton canonical decompositions to their unified forms, so NFC silently maps them. This is desirable — it unifies duplicate encodings of one character — but it means **normalisation must happen before `lexeme_id` derivation**, not after. Normalising after would give the compatibility form and the unified form two different ids for the same word.

### 2. Grapheme-safe iteration, enforced by lint

| Banned | Use instead |
|---|---|
| `str.length` for anything user-facing | `graphemeLength(str)` |
| `str[i]`, `str.charAt(i)`, `str.charCodeAt(i)` | `Array.from(str)`, `str.codePointAt(i)` |
| `str.split('')` | `Array.from(str)` |
| `str.substring/slice` for truncation | `graphemeSlice(str, n)` |
| `[一-鿿]` | `\p{Script=Han}` with the `u` flag |
| Any regex without `u` | `u` flag mandatory (lint rule `require-unicode-regexp`) |

- **Code points** (`Array.from`, `for…of`) for hanzi iteration — correct for SIP characters, and hanzi carry no combining marks.
- **Grapheme clusters** (`Intl.Segmenter(locale, { granularity: 'grapheme' })`) for anything user-visible: truncation, cursor movement, character counts, and *especially* pinyin, which does carry combining marks.
- **Hermes caveat:** Hermes' `Intl` support is partial and `Intl.Segmenter` availability must be verified against the pinned Hermes version at build time. If absent, polyfill (~30 KB). This is a build-time assertion in CI, not a runtime `typeof` check that silently degrades. **Action for `@sc-dev`: verify before writing `graphemeLength`.**
- `graphemeLength` / `graphemeSlice` live in `packages/domain/text.ts` and are the only two functions permitted to touch segmentation.

### 3. Comparison and collation

- SQLite's default `BINARY` collation over UTF-8 is exactly right for equality on NFC text and is what the `UNIQUE (simplified, traditional, pinyin_key, sense_ordinal)` constraint uses.
- **`NOCASE` is banned on any column containing CJK** — it is ASCII-only and would be a lie about what it does. It is fine on `pinyin_search_u` / `pinyin_search_v`, which are ASCII by construction.
- Sorting a Chinese word list by "alphabetical" order means sorting by `pinyin_key`, not by codepoint. Codepoint order over hanzi is meaningless to a learner.

### 4. Fonts, and the SIP decision

**Decision: v1 does not bundle a Supplementary-Ideographic-Plane font.**

The reasoning is a size/coverage trade with a clear answer at v1's scope:

- The platform CJK fonts (PingFang SC on iOS, Noto Sans CJK SC on Android) cover the URO (U+4E00–U+9FFF) and Extension A well, and **do not cover Extension B and beyond**. Rendering an Ext-B character on a stock device produces tofu.
- Covering SIP requires bundling something like Plangothic or HanaMin — **~15–20 MB**, on top of an RN shell (~30 MB), the catalogue (~2 MB), tone-drill audio (~9 MB) and the first-300-words audio (~7 MB). That is a ~25% increase in install size to render characters that do not appear in our content.
- **v1's content contains no SIP characters.** The starter catalogue is HSK 1–3 plus top-2000 frequency (backlog P11); every character in that set is in the URO. This is not an assumption — it is enforced.

So instead of the font, we ship three things that cost nothing:

1. **All code is SIP-safe regardless** (§2). This is non-negotiable and free, and it is what makes bundling a font later a pure asset change rather than a bug hunt.
2. **A catalogue build lint** that fails the build if any character falls outside a whitelist of BMP CJK blocks (URO, Ext A, Compatibility Ideographs, plus CJK punctuation). Learner-created content is checked at the same boundary.
3. **A declared fallback chain plus a graceful miss.** iOS: `PingFang SC` → `PingFang TC` → `Songti SC` → system. Android: `Noto Sans CJK SC` → `Noto Sans CJK TC` → system. If a codepoint is outside the declared coverage set (checked against a build-time coverage table, since runtime tofu detection is unreliable), render the codepoint and its Unicode name rather than an empty box.

**Reversibility: cheap.** Bundling Plangothic (SIL OFL) becomes a v1.1/v2 decision the moment the catalogue reaches HSK 6 or accepts arbitrary learner input. Nothing in the schema or the code changes; the coverage table and the asset do.

Also required by NFR-6: tone-marked pinyin must render in the *Latin* font, not fall through to the CJK font (which renders `ǘ` at a different weight and metrics). Declare the Latin face first in the chain for pinyin text runs, and test `lǜ`, `ǘ`, `ǚ`, `ǹ`, `ḿ`, `ê̄` explicitly in the typography snapshot suite.

### 5. Simplified ↔ traditional: stored, never converted

Restating ADR-004 §2 because it is a Unicode-shaped trap: the mapping is many-to-many (`发` ← {`發`, `髮`}), so **there is no conversion function anywhere in the codebase**. The display toggle selects a stored column. This is both more correct and cheaper than integrating OpenCC.

### 6. Pinyin input parsing (v1 schema, v1.1 grader)

Learner-typed input is NFC-normalised, then parsed by a **table-driven parser over the finite Mandarin syllable inventory** (~410 base syllables × 5 tones), not by a regex over diacritics. This is the only approach that handles:

- both input styles: `nv3` / `nü3` / `nǚ` / `nu3` all parse to `{initial: 'n', final: 'ü', tone: 3}`;
- unsegmented input: `xian` is ambiguous between `xi-an` and `xian`, resolved by the apostrophe convention and by preferring the longest valid syllabification that matches the expected answer's length;
- erhua (`hua1r`, `huār`);
- the `ê` / `m` / `n` interjection syllables that have no precomposed diacritic forms.

Property test: for all 410 × 5 combinations, `parse(renderNumbered(s)) == parse(renderDiacritic(s)) == s`.

Per pedagogy §4, **toneless input is a failure, not a retry prompt** — the parser accepts it, produces `tone: 0`, and the grader rates it 1. The parser never rejects input; grading is the grader's job.

## Consequences

**Good**
- The bug class simply does not exist: no UTF-16 arithmetic, no comparison-time normalisation, no runtime script conversion.
- Identity is stable across Unicode versions because normalisation happens before derivation and the Unicode version is recorded.
- v1 saves ~15–20 MB of install size for zero content impact.

**Bad / accepted**
- The lint rules will annoy people who want to `.slice()` a string. That is the intended effect.
- We may need a ~30 KB `Intl.Segmenter` polyfill on Hermes.
- The catalogue lint means a linguist who wants to add a rare character has to raise it as a decision (bundle the font) rather than just adding it. That is the correct escalation.
- The table-driven pinyin parser is a real component with a long tail — budgeted at ~2.5 person-weeks, against the backlog's 1.5 for G3. See `overview.md` §8.
