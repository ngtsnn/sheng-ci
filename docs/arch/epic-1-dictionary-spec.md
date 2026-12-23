# Epic 1 — Dictionary Technical Spec (Canonical)

- **Status:** Accepted / Implementing
- **Date:** 2026-12-23
- **Owner:** `sc-tech-lead`
- **Governing ADR:** [ADR-003 — PWA Pivot](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/arch/adr/003-pwa-pivot.md) (ClickUp: `2kzn6pj4-158` / `2kzn6pj4-238`)
- **ClickUp canonical summary:** Doc `2kzn6pj4-158` / Page `2kzn6pj4-258` (`Epic 1 — Dictionary Technical Spec (Canonical)`)
- **Licence register:** [corpus-licences.md](file:///Users/anhtu/Desktop/tupa/self/sheng-ci/docs/arch/corpus-licences.md)

---

## 1. Architecture Overview

Epic 1 ships a **Vietnamese-first Chinese dictionary SPA PWA** hosted on **Cloudflare Pages** with **Supabase Free Postgres** serving all 4 search modes through a single RPC (`search_dictionary`). Auth is deferred; **Sổ tay (notebook)** and search history live locally on-device with JSON/CSV export and import.

```mermaid
flowchart TD
    User["Learner Browser / Installed PWA"]
    subgraph Client["apps/web (Vite + React 19 SPA PWA on Cloudflare Pages)"]
        UI["Tailwind v4 + shadcn/ui (Radix) + Lucide"]
        SW["vite-plugin-pwa Service Worker (app shell)"]
        TQ["TanStack Query + AbortController (300ms debounce)"]
        Repo["DictionaryRepository interface"]
        SupaRepo["SupabaseDictionaryRepository"]
        FixtureRepo["LocalFixtureDictionaryRepository (no-env fallback)"]
        LocalStore["Local Storage / IndexedDB (Sổ tay + History + Settings)"]
    end
    subgraph Core["packages/dictionary-core"]
        Norm["NFC, Pinyin 3-form, Vietnamese diacritics, CJK code-point utils"]
        Types["Entry, Character, Report, Notebook types + E3 guard helpers"]
        Guard["Query Guard (1-char CJK / 2-char Latin)"]
    end
    subgraph Backend["Supabase Free Postgres (prod + staging)"]
        RPC1["RPC: search_dictionary"]
        RPC2["RPC: health_ping"]
        RPC3["RPC: watchdog_stats (service_role)"]
        T1["dictionary_entries"]
        T2["dictionary_characters"]
        T3["entry_reports (anon insert)"]
        T4["search_analytics (anon, zero PII)"]
    end
    subgraph CI["CI / CD"]
        GL["GitLab CI weekly schedule (C3 keep-alive + egress watchdog + migrations)"]
        GH["GitHub Actions (public checks + corpus ETL)"]
    end

    User --> UI
    UI --> TQ
    UI --> LocalStore
    UI --> SW
    TQ --> Guard
    Guard --> Repo
    Repo --> SupaRepo
    Repo --> FixtureRepo
    SupaRepo --> RPC1
    SupaRepo --> T2
    SupaRepo --> T3
    RPC1 --> T1
    RPC1 --> T4
    GL --> RPC2
    GH -.->|"corpus seed artifacts"| T1
    Core --> Client
```

---

## 2. Monorepo Layout

```text
apps/
  web/                     Vite + React 19 + TypeScript SPA PWA (Cloudflare Pages)
    public/_redirects      SPA fallback: /* /index.html 200
    src/features/
      search/              4-mode search UI, query guard, D5/D9 states
      word-detail/         Word Detail page + sheet/side panel (D2 hierarchy, strict E3)
      character-view/      D6 character view, 米字格, static/animated stroke order
      notebook/            Local offline Sổ tay + JSON/CSV export/import
      reports/             Report-an-Error submission UI -> entry_reports
      shell/               Responsive desktop/tablet/mobile nav shell
      settings/            Theme/display settings + D10 Open Licences & Attribution
  mobile/                  Expo + heroui-native (PARKED as-is; keep imports intact)
packages/
  dictionary-core/         @sheng-ci/dictionary-core (pure TS: normalization, identity, query guard, types, fixtures)
  theme/                   @sheng-ci/theme (D7/D8 design tokens, Jade/Amber/Coral, HSK 1-9, light/dark)
  i18n/                    @sheng-ci/i18n (vi/en locales, straight quotes in VI copy)
  api/                     @sheng-ci/api (kept for parked mobile / future non-Supabase calls)
  tsconfig/                @sheng-ci/tsconfig (shared TS configs)
supabase/                  SQL migrations, RLS policies, RPC definitions, seed helpers
scripts/corpus/            ETL pipeline (CC-CEDICT, CVDICT, Unihan, HSK 3.0, hanzi-writer-data, overrides)
docs/                      Team artifacts (canonical ADR-003, Epic 1 spec, corpus licences, publish map)
.gitlab-ci.yml             Weekly C3 keep-alive/egress watchdog + protected migrations
```

---

## 3. Database Schema Summary (Supabase Postgres)

All tables use standard Postgres DDL (P6 portable).

### 3.1 `dictionary_entries`
Stores vocabulary entries keyed on the Chinese-language identity tuple rather than bare hanzi.

- **Identity key (`id`, `text` PK):** `simplified|traditional|pinyin_numbered` (NFC, lowercased, single-space-separated syllables, `ü`-normalized) — prevents conflating homographs such as `行` (`xíng`/`háng`) or `长` (`cháng`/`zhǎng`) and many-to-many simplified↔traditional mappings.
- **Core columns** (matching `supabase/migrations/0001_dictionary_schema.sql`):
  - `id` (`text` PK, normalized `simplified|traditional|pinyin_numbered`)
  - `simplified` (`text`, NFC)
  - `traditional` (`text`, NFC)
  - `traditional_variants` (`text[]`, alternate traditional variants only; excludes `simplified` and duplicate `traditional`)
  - `pinyin_toned` (`text`, e.g., `nǐ hǎo`, preserves `ǖ ǘ ǚ ǜ`)
  - `pinyin_numbered` (`text`, lowercased, single-space-separated syllables, `ü`-normalized, e.g., `ni3 hao3`, `nü3`, `lü3 you2`)
  - `pinyin_toneless` (`text`, e.g., `ni hao`, tone-stripped search column)
  - `pinyin_compact` (`text`, space-free lowercase ASCII toneless pinyin, e.g., `nihao`, `luyou`)
  - `han_viet` (`text`, composed word-level reading, accented)
  - `han_viet_folded` (`text`, folded via `public.fold_vi_text` for search)
  - `hsk_level` (`smallint`, nullable, `1`–`9`)
  - `frequency_rank` (`integer`, nullable, internal ranking signal only — never displayed in the learner UI)
  - `source` (`text`: `hsk_bundled` | `cedict` | `cvdict` | `curated`)
  - `is_verified` (`boolean`, **NOT NULL DEFAULT `false`** — CVDICT seeds MUST be `false`)
  - `provenance` (`jsonb` object matching `EntryProvenance`: `{ source, license, machineGenerated, reviewedBy?, reviewedAt? }`)
  - `verdict` (`jsonb`, nullable object matching `HanVietVerdict`: `{ type, hanViet, summaryVi, summaryEn, examples? }` — **DB CHECK constraint `chk_dictionary_entries_e3_verdict` enforces `is_verified = true or verdict is null`**)
  - `senses` (`jsonb` array matching `EntrySense[]`: `{ order, pos?, definitionVi, definitionEn?, measureWord?, example? }`)
  - `definitions_vi_folded` (`text`, precomputed folded Vietnamese definitions)
  - `definitions_en_folded` (`text`, precomputed folded English definitions)
  - `related_ids` (`text[]`, natural keys of related entries)
  - `updated_at` (`timestamptz`)
- **Indexes:** B-tree `text_pattern_ops` prefix indexes (`simplified`, `traditional`, `pinyin_toneless`, `pinyin_compact`, `pinyin_numbered`, `han_viet_folded`), GIN `pg_trgm` indexes (`simplified`, `traditional`, `definitions_vi_folded`, `definitions_en_folded`, `han_viet_folded`), GIN on `traditional_variants`, and filter indexes on `hsk_level` and `is_verified`.

### 3.2 `dictionary_characters`
Character-level metadata for D6 Character View.

- **Key:** `char` (`text`, single NFC Unicode code point — supports supplementary-plane hanzi via Postgres UTF-8 `char_length(char) = 1`).
- **Columns:**
  - `char` (`text` PK)
  - `code_point_hex` (`text`, matches `^U\+[0-9A-F]{4,6}$`)
  - `han_viet_readings` (`text[]`, from Unihan `kVietnamese`)
  - `pinyin_readings` (`text[]`)
  - `radical` (`text`, from Unihan `kRSUnicode`)
  - `radical_number` (`smallint`, nullable, `1`–`214`)
  - `stroke_count` (`smallint`, from Unihan `kTotalStrokes`)
  - `components` (`text[]`)
  - `decomposition` (`text`, nullable)
  - `hsk_level` (`smallint`, nullable, `1`–`9`)
  - `hsk_skill` (`text`, nullable: `writing` = `书写` / `recognition` = `认读` badge)
  - `stroke_data` (`jsonb`, nullable, derived from `hanzi-writer-data` when bundled/served)
  - `is_verified` (`boolean`, NOT NULL DEFAULT `false`)
  - `provenance` (`jsonb` object matching `EntryProvenance`)
  - `updated_at` (`timestamptz`)

### 3.3 `entry_reports`
Anonymous "Report an Error" submissions.

- **Columns:** `id` (`uuid` PK), `entry_id` (`text` FK referencing `dictionary_entries(id)` on delete cascade), `category` (`text`: `definition_vi` | `han_viet` | `pinyin` | `verdict` | `other`), `note` (`text`, nullable, `<= 1000` chars), `status` (`text`, default `open`: `open` | `resolved` | `dismissed`), `created_at` (`timestamptz`).
- **Privacy:** No user id, session id, or IP stored. Public INSERT only with `status = 'open'`.

### 3.4 `search_analytics`
Anonymous aggregate telemetry feeding the E3/E5 corpus review queue (accepted Page 00 amendment).

- **Columns ONLY:**
  - `id` (`bigint` generated always as identity PK)
  - `query_norm` (`text`, folded/normalized, length `1`–`80`)
  - `query_kind` (`text`: `hanzi` | `pinyin` | `vietnamese` | `empty`)
  - `result_count` (`integer`, `>= 0`)
  - `created_at` (`timestamptz`, default `now()`)
- **Hard privacy invariant:** **ZERO `user_id`, ZERO `session_id`, ZERO IP address, ZERO user-agent.**
- **Retention:** 90-day retention pruning runs in the watchdog/maintenance path.

---

## 4. RLS Policies & RPC Contracts

### 4.1 Row-Level Security (RLS)

| Table | `anon` SELECT | `anon` INSERT | `anon` UPDATE / DELETE | Notes |
|---|---|---|---|---|
| `dictionary_entries` | Allow (or via `search_dictionary` RPC only) | Deny | Deny | Read-only public corpus |
| `dictionary_characters` | Allow | Deny | Deny | Read-only public character data |
| `entry_reports` | Deny | Allow (with payload length checks) | Deny | Write-only anonymous error reports |
| `search_analytics` | Deny | Via `SECURITY DEFINER` RPC only | Deny | Prevents public table scraping |

### 4.2 `search_dictionary(p_query text, p_limit integer default 20)` RPC
Single round-trip search endpoint covering all 4 modes with deterministic ranking and anonymous analytics logging.

- **Input parameters:**
  - `p_query` (`text`, NFC-normalized, trimmed; caller enforces 1-char CJK / 2-char Latin minimum)
  - `p_limit` (`integer`, default `20`, clamped server-side to `1..50`)
- **Output payload (`jsonb`):**
  - `items`: array of entries (`id`, `simplified`, `traditional`, `traditionalVariants`, `pinyinToned`, `pinyinNumbered`, `pinyinToneless`, `pinyinCompact`, `hanViet`, `hskLevel`, `source`, `isVerified`, `provenance`, `verdict`, `senses`, `relatedIds`, `updatedAt`, `matchKind`, `score`). The repository layer maps each item to `SearchResultItem` using canonical `SearchMatchReason`.
  - `total` (`integer`)
  - `query` (`text`)
  - `queryNorm` (`text`, folded, max 80 chars)
  - `queryKind` (`hanzi` | `pinyin` | `vietnamese` | `empty`)
- **Behaviour:**
  - Enforces query length guard server-side as well (returns empty for `< 1` Han code point or `< 2` non-Han code points)
  - Inserts one anonymous row into `search_analytics` (`query_norm`, `query_kind`, `result_count`, `created_at`) — no PII
  - Defense-in-depth E3 guard: `case when e.is_verified then e.verdict else null end as verdict`
  - Ranking prioritizes exact headword/pinyin/Hán-Việt matches, `is_verified = true`, HSK level, and `frequency_rank`

### 4.3 `health_ping()` and `watchdog_stats()` RPCs
- **`health_ping()`** (public `anon`/`authenticated`/`service_role`): lightweight liveness check returning `{ ok, entry_count, verified_count, checked_at }` without DB internals or PII.
- **`watchdog_stats()`** (`service_role` only): invoked weekly by GitLab CI (C3) to keep Supabase Free active and check storage/health. Returns `{ ok, entry_count, verified_count, character_count, open_reports_count, analytics_rows_24h, db_size_bytes, checked_at }`.
- **Maintenance & follow-up:** `search_analytics` retention pruning (90 days) runs in the watchdog/maintenance path. Egress monitoring via the Supabase Management API is noted as a follow-up item.

---

## 5. `DictionaryRepository` Interface

All UI/query code talks exclusively to the canonical contract in `packages/dictionary-core/src/types.ts` (P6 portability — zero raw Supabase calls inside components):

```ts
export interface EntryProvenance {
  source: string;
  license: string;
  machineGenerated: boolean;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface HanVietVerdict {
  type: "cognate" | "false_friend" | "morpheme" | "no_route";
  hanViet: string;
  summaryVi: string;
  summaryEn: string;
  examples?: string[];
}

export interface EntrySense {
  order: number;
  pos?: string;
  definitionVi: string;
  definitionEn?: string;
  measureWord?: string;
  example?: ExampleSentence;
}

export type SearchMatchReason =
  | "hanzi_exact"
  | "hanzi_prefix"
  | "hanzi_contains"
  | "pinyin_exact"
  | "pinyin_prefix"
  | "han_viet_exact"
  | "han_viet_prefix"
  | "vi_definition"
  | "en_definition";

export interface SearchResponse {
  items: SearchResultItem[];
  total: number;
  query: string;
  queryNorm: string;
  queryKind: "hanzi" | "pinyin" | "vietnamese" | "empty";
  source: "supabase" | "fixture";
}

export type EntryReportCategory =
  | "definition_vi"
  | "han_viet"
  | "pinyin"
  | "verdict"
  | "other";

export interface EntryReportPayload {
  entryId: string;
  category: EntryReportCategory;
  note?: string;
}

export interface DictionaryRepository {
  mode: "supabase" | "fixture";
  search(
    query: string,
    opts?: { limit?: number; signal?: AbortSignalLike },
  ): Promise<SearchResponse>;
  getEntry(
    id: string,
    opts?: { signal?: AbortSignalLike },
  ): Promise<DictionaryEntry | null>;
  getEntriesByIds(
    ids: string[],
    opts?: { signal?: AbortSignalLike },
  ): Promise<DictionaryEntry[]>;
  getCharacter(
    char: string,
    opts?: { signal?: AbortSignalLike },
  ): Promise<CharacterRecord | null>;
  submitReport(
    payload: EntryReportPayload,
    opts?: { signal?: AbortSignalLike },
  ): Promise<{ ok: boolean; id?: string }>;
}
```

**Implementations:**
1. **`SupabaseDictionaryRepository`** — uses `@supabase/supabase-js` calling `search_dictionary`, `dictionary_entries`, `dictionary_characters`, `entry_reports`, and `health_ping`.
2. **`LocalFixtureDictionaryRepository`** — automatically selected when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are unset. Uses curated fixture entries covering all Chinese-language test classes (supplementary-plane char, traditional variant, `ǚ`-class syllable, multi-character tone sandhi, verified vs unverified entries).

---

## 6. D1–D10 UI / UX Contracts

Penpot is **retired as a design gate** (reference-only). Implementation follows these contracts directly using **Tailwind CSS v4 + shadcn/ui (Radix) + Lucide icons**:

| ID | Surface / Rule | Epic 1 Contract |
|---|---|---|
| **D1** | Entry points map | Direct `/` search home, `/word/:id` word detail, `/char/:char` character view, `/notebook` local Sổ tay, `/settings` (+ licences). Desktop supports side panel/sheet alongside results. |
| **D2** | Word entry field hierarchy | Headword (CJK serif/kai), pinyin toned (+ numbered/sandhi note where relevant), Hán-Việt, HSK band badge, Vietnamese definition, English fallback gloss (if present), examples, and Report-an-Error action. **Strict E3 rule:** if `is_verified === false`, **suppress the Hán-Việt cognate/false-friend verdict card completely** and render an **amber `Chưa kiểm duyệt` banner** instead. |
| **D3** | Word detail sheet / panel | Shared component usable as a slide-over sheet/side panel on desktop or full route `/word/:id` on mobile; links individual characters to D6 Character View; save/unsave to local Sổ tay. |
| **D4** | Search screen | Single smart search bar supporting all 4 modes; **1-char min for CJK hanzi (`\p{Script=Han}`), 2-char min for Latin/pinyin/VI**, **300 ms debounce**, `AbortController`. Mode indicator / HSK filter chips; recent local search history; keyboard-accessible results. |
| **D5** | Loading, empty, offline & error states | Distinct states for: initial idle (D9), below min length hint, loading skeleton, empty results (with Report/missing-word cue), network/offline search unavailable (explicitly noting Sổ tay + history still work offline), server error/retry, and fixture-mode indicator when running without Supabase env. |
| **D6** | Character view | **米字格** practice grid, static stroke frames + animated stroke order (`hanzi-writer` / `hanzi-writer-data`), HSK 3.0 **`书写` / `认读`** badge, radical (`kRSUnicode`), stroke count (`kTotalStrokes`), Unihan `kVietnamese` readings, traditional variants. |
| **D7** | CJK + Vietnamese typography | `LXGW WenKai SC` / `Noto Serif SC` for hanzi headwords, `Noto Sans SC` for inline CJK, `Inter` for Latin/Vietnamese chrome. Dedicated larger CJK sizes with generous line-height. Vietnamese copy line-height >= 1.5 for stacked diacritics; **straight quotes (`"`) only**. Verify `ǖ ǘ ǚ ǜ` render cleanly at all sizes. |
| **D8** | Design tokens | Jade primary (`#0E6E5A` light / `#2BB594` dark), Amber unverified, Coral false-friend, HSK 1–9 bands, light and dark mode themes, >= 44 px minimum touch targets. |
| **D9** | First-run & pre-search state | Explains what the dictionary covers, gives tappable example queries across all 4 modes (including a 1-char CJK example like `学` or `开`), shows recent local history, and states honestly that Epic 1 search requires network while Sổ tay works offline. |
| **D10** | Open Licences & Attribution | Accessible from Settings (`/settings` or `/licences`), listing attributions and licences for CC-CEDICT (CC BY-SA 4.0), CVDICT (CC BY-SA 4.0), Unicode Unihan (Unicode License v3), `hanzi-writer-data` / Make Me a Hanzi (Arphic Public License), HSK 3.0, fonts (SIL OFL 1.1), and Lucide (ISC), with links to licence texts and notice of modifications. |

---

## 7. Chinese-Language Engineering Rules

- **Text handling:** Always normalize input/output to **NFC** at the boundary. Iterate strings by Unicode code point (`Array.from(str)` / `for (const ch of str)`) or `Intl.Segmenter` grapheme clusters — **never** by UTF-16 `.length` or `str[i]`, which splits supplementary-plane hanzi (e.g., CJK Extension B+).
- **Identity:** Never key vocabulary records, notebook items, or caches by bare hanzi string. Always use `simplified|traditional|pinyin_numbered` (NFC, lowercased, single-space-separated syllables, `ü`-normalized).
- **Pinyin:** Always store toned, numbered, and tone-stripped forms. Search against the stripped form for toneless queries. Explicitly test `ǖ ǘ ǚ ǜ` rendering and normalization (`ü` / `u:` / `v` input handling where supported).
- **Typography:** Never let a Latin-first font render hanzi. Separate CJK font stacks explicitly with generous line-height.
- **Time (future SRS / notebook timestamps):** Store ISO-8601 UTC timestamps; ensure any date-boundary logic survives DST and timezone travel when SRS arrives in later epics.

---

## 8. Testing Matrix

Minimum required verification across unit (`packages/dictionary-core`, `apps/web`), RPC/SQL, and UI checks:

| Category | Required Test Cases |
|---|---|
| **Supplementary-plane hanzi** | E.g., `𠀀` / `𠮷` (U+20000+ / surrogate pair) — character counting, iteration, URL encoding in `/char/:char`, single-char CJK query guard (`\p{Script=Han}`), no split surrogate bugs |
| **Traditional variants & homographs** | Many-to-many simp↔trad and polyphones (`行` `xíng`/`háng`, `长` `cháng`/`zhǎng`) kept distinct by identity tuple |
| **`ǚ`-class pinyin syllable** | E.g., `lǚ` / `nǚ` / `lü3` / `nv` — normalization, 3-form storage, search match, glyph rendering of `ǖ ǘ ǚ ǜ` at all sizes |
| **Multi-character tone sandhi** | E.g., `你好` (`nǐ hǎo` → spoken `[ní hǎo]`), `一` / `不` sandhi words — preserved accurately without mutating citation pinyin |
| **Query egress guard** | 1-char CJK triggers search (`一`, `学`, `开`); 1-char Latin does NOT trigger search; 2-char Latin triggers search; 300 ms debounce coalesces rapid input; `AbortController` cancels in-flight requests |
| **Strict E3 invariant** | `is_verified === false` entry hides Hán-Việt cognate/false-friend verdict card completely and renders amber `Chưa kiểm duyệt` banner; `is_verified === true` allows verdict card |
| **4-mode search** | Hanzi exact/prefix, pinyin toned/toneless/numbered, Hán-Việt with/without dấu, Vietnamese definition FTS |
| **Offline Sổ tay & export/import** | Add/remove/edit note offline, reload PWA, export JSON & CSV, re-import round-trip safely without duplicates |
| **Accessibility & themes** | Light + dark mode contrast, 44 px min touch targets, keyboard nav, line-height >= 1.5 for VI diacritics, straight quotes (`"`) only |
| **No-env fallback** | App boots and searches cleanly via `LocalFixtureDictionaryRepository` when Supabase env vars are unset |

---

## 9. Epic 1.5 Handoff Boundaries

Deferred cleanly out of Epic 1 (do NOT build in Epic 1):

- **Local IndexedDB search index** (web-native NDJSON or MessagePack shards ingested directly into IndexedDB — no SQLite WASM on first load).
- **Cloudflare R2 shard delivery & delta manifest** (with GitHub Releases as named swap target — ticket C15).
- **Opt-in offline download UX** + `navigator.storage.persist()` & Safari 7-day eviction handling (ticket E7).
- **Cloudflare Worker edge cache** in front of `search_dictionary` (triggered at ~60% of 5 GB/mo Supabase egress).
- **Accounts / auth / cloud notebook sync** (still deferred beyond Epic 1).
- **Client error tracking (Sentry)** (deferred post-launch, requires PII/query scrubbing rules first).
