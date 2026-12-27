# Sheng Ci Corpus ETL & Seed Pipeline

Offline build scripts that combine open Chinese/Vietnamese dictionary sources into
normalized JSONL artifacts (`dist/entries.jsonl`, `dist/characters.jsonl`) and upsert
them idempotently into Supabase Postgres.

> **Operating Principle P5 (Licences are a cost):** Every dataset's licence and
> obligation must be recorded and approved before shipping to learners. Do NOT bundle
> or deploy an asset whose licence is marked `UNVERIFIED`.

## 1. Source Datasets & Licences

| Dataset | Download | Used for | Licence & obligation |
|---|---|---|---|
| **CC-CEDICT** | https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz | Core Chinese–English dictionary, simplified/traditional forms, numbered pinyin | **CC BY-SA 4.0** — attribution + share-alike on derived dictionary data |
| **CVDICT** | Upstream Vietnamese CC-CEDICT-format release (verify repo/release tag before use) | Vietnamese gloss overlay | **`UNVERIFIED`** — inspect and record upstream licence before shipping |
| **Unicode Unihan** | https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip (`Unihan_Readings.txt`, `Unihan_IRGSources.txt`) | `kVietnamese` (Hán-Việt), `kMandarin`, `kRSUnicode`, `kTotalStrokes` | **Unicode License v3** — permissive, include copyright/permission notice |
| **HSK 3.0 wordlist** | Official HSK 3.0 syllabus / verified open conversion CSV or JSON | `hsk_level` tagging | **`UNVERIFIED`** — verify source repo licence before bundling |
| **hanzi-writer-data** | https://github.com/chanind/hanzi-writer-data (`data/<char>.json`) | Stroke-order medians/strokes (optional) | **Arphic Public License** (derived from Make Me A Hanzi) — verify redistribution/attribution obligation |
| **curated-overrides.json** | Committed in this directory | Verified starter entries with Vietnamese verdicts & tone-sandhi notes | Sheng Ci curated seed |

## 2. Build JSONL Artifacts

Requires **Node >= 20.9**.

### Smoke build (curated overrides only — no external downloads needed)

```bash
npx tsx scripts/corpus/build-corpus.ts \
  --overrides scripts/corpus/curated-overrides.json \
  --out-dir scripts/corpus/dist
```

### Full corpus build

Place downloaded sources under a gitignored temp folder (e.g. `/tmp/sheng-ci-raw/`):

```bash
npx tsx scripts/corpus/build-corpus.ts \
  --cedict /tmp/sheng-ci-raw/cedict_ts.u8 \
  --cvdict /tmp/sheng-ci-raw/cvdict.u8 \
  --unihan /tmp/sheng-ci-raw/unihan \
  --hsk /tmp/sheng-ci-raw/hsk3.csv \
  --hanzi-writer /tmp/sheng-ci-raw/hanzi-writer-data/data \
  --overrides scripts/corpus/curated-overrides.json \
  --out-dir scripts/corpus/dist
```

Outputs:
- `dist/entries.jsonl` — natural-keyed on `simplified|traditional|pinyin_numbered`; **E3 invariant enforced** (`isVerified === false` ⇒ `verdict === null`)
- `dist/characters.jsonl` — single-code-point character metadata (handles Ext-B+ such as `𠮷` `U+20BB7`)
- `dist/manifest.json` — counts, timestamps, input flags, and combined licence list

## 3. Validate & Seed Supabase

Dry-run (no network call, validates JSONL & E3 invariant):

```bash
npx tsx scripts/corpus/seed-supabase.ts --dry-run
```

Idempotent batched upsert (500 rows/batch via PostgREST `resolution=merge-duplicates`):

```bash
SUPABASE_URL="https://<project-ref>.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>" \
  npx tsx scripts/corpus/seed-supabase.ts \
  --entries scripts/corpus/dist/entries.jsonl \
  --characters scripts/corpus/dist/characters.jsonl \
  --batch-size 500
```

> Never commit `SUPABASE_SERVICE_ROLE_KEY` or raw downloaded corpora to git.

## 4. Tests & Typecheck

```bash
npx vitest run scripts/corpus/__tests__/parsers.test.ts
```
