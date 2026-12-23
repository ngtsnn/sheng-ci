# ADR-003 — PWA Pivot: Platform, Client Stack, Data Path and Delivery

- **Status:** `accepted`
- **Date:** 2026-12-23 (originally proposed 2026-09-14)
- **Decider:** Tuna
- **Author:** `sc-tech-lead`
- **ClickUp canonical doc:** [ADR-003 — PWA pivot](https://app.clickup.com/90182998596/docs/2kzn6pj4-158/2kzn6pj4-238) (`2kzn6pj4-158` / `2kzn6pj4-238`)
- **Supersedes:** ADR-001 v2 entirely
- **Amends:** ADR-002 §1, §2, §4; Page 00 (`2kzn6pj4-38`) degradation rule & analytics section; Page 03 (`2kzn6pj4-98`)
- **Reverses:** C5 (RN + Expo mobile-first)

> **Note:** Every quota and free-tier figure below carries the date verified in the ClickUp ADR-003 record per P3. Free tiers change without notice — re-verify directly on vendor pricing pages before changing infrastructure or crossing thresholds.

---

## 1. Context

Sheng Ci moves to **PWA-first**. Web is the primary shipping surface; native mobile (`apps/mobile`, Expo + `heroui-native`) is **parked as-is** (unbuilt, imports intact) until sponsorship arrives or PWA capabilities cease to meet requirements.

- Previous ADR-001 v2 selected Supabase purely on React Native client maturity. With native mobile parked, that axis is gone and the decision was re-evaluated on web PWA criteria.
- **SEO is explicitly not a goal** for Epic 1 (recorded with dissent: organic search is a major free distribution channel, and build-time static prerendering remains an option later if needed).
- **Penpot is retired as a design gate** and retained as reference-only.

---

## 2. Decisions (Accepted 2026-12-23)

### 2.1 Client Stack & Web UI Layer
- Replace Next.js in `apps/web` with a **Vite + React 19 + TypeScript SPA PWA**:
  - `vite-plugin-pwa` for service worker, app-shell precaching, and update flow
  - React Router v7 for client-side routing
  - TanStack Query for async state/caching
  - `@supabase/supabase-js` for the direct data path (`packages/api` axios client is not on the Epic 1 dictionary path)
- **Web UI stack:** Tailwind CSS v4 + shadcn/ui-style Radix primitives + Lucide icons.
  - D7/D8 tokens: Jade primary (`#0E6E5A` light / `#2BB594` dark), Amber unverified, Coral false-friend, HSK 1–9 bands, light and dark modes
  - CJK typography: `LXGW WenKai SC` / `Noto Serif SC` headwords, `Noto Sans SC` inline, `Inter` Latin/Vietnamese chrome
  - Accessibility & copy: 44 px minimum touch targets, line-height >= 1.5 for Vietnamese stacked diacritics, straight quotes (`"`) only in Vietnamese copy
- **Hosting:** **Cloudflare Pages** (static `apps/web/dist` with `apps/web/public/_redirects` SPA fallback). Vercel Hobby was not selected due to its non-commercial restriction and Pro ($20/user/month) cliff.
- **`apps/mobile`** (Expo + `heroui-native`) stays parked untouched in the monorepo.

### 2.2 Search Architecture & Query Egress Guard (Epic 1)
- **Server-only search in Epic 1** via **Supabase Free Postgres RPC (`search_dictionary`)** implementing all four ADR-002 modes in a single round trip with server-side ranking:
  1. Hanzi (exact and prefix)
  2. Pinyin (toned, toneless, numbered)
  3. Hán-Việt (with and without dấu)
  4. Vietnamese definition full-text
- **Query egress guard (confirmed 2026-12-23):**
  - **1-character minimum for CJK hanzi** (`\p{Script=Han}` so single-character words like `一`, `学`, `开` work)
  - **2-character minimum for Latin / pinyin / Vietnamese**
  - **300 ms debounce**
  - **`AbortController` request cancellation** on new input or unmount
- **Local fallback:** `LocalFixtureDictionaryRepository` runs automatically when Supabase environment variables are unset (local dev, CI, previews, tests).
- **Local IndexedDB search index + Cloudflare R2 shard downloads defer to Epic 1.5.** (Web shards will use NDJSON or MessagePack into IndexedDB, not SQLite WASM.)

### 2.3 Auth Deferred
- Authentication and account sync are **deferred out of Epic 1**.
- Epic 1 ships a **local offline Sổ tay (notebook)** with **JSON/CSV export and import** instead.

### 2.4 Data Sourcing & Strict E3 Invariant
- Corpus sources: **CC-CEDICT**, **CVDICT** (`is_verified = false`), **Unicode Unihan** (`kVietnamese`, `kRSUnicode`, `kTotalStrokes`), **HSK 3.0**, **`hanzi-writer-data`**, and **curated overrides**. See `docs/arch/corpus-licences.md` for P5 licence obligations.
- **Strict E3 invariant:** Whenever `is_verified === false`, the **Hán-Việt cognate/false-friend verdict card is completely suppressed** and an amber **`Chưa kiểm duyệt`** banner is displayed instead.

### 2.5 Accepted Page 00 Amendments
1. **Time-boxed Epic 1 offline exception:** Search requires a network connection in Epic 1 until Epic 1.5 ships the local IndexedDB index + R2 shards. Local Sổ tay, search history, and app shell remain usable offline.
2. **Anonymous server-side search analytics:** Allowed in `search_analytics` with strict minimal retention — **`query_norm`, `query_kind`, `result_count`, `created_at` ONLY** (zero user id, zero session id, zero IP). No third-party analytics or error-tracking SDK ships in Epic 1.

### 2.6 Hosting, Delivery & CI Split
- **Production/staging DB:** Supabase Free Postgres (2 projects total = prod + staging). No per-branch databases.
- **Migrations & C3 keep-alive / egress watchdog:** GitLab CI weekly pipeline schedule using protected variables (no 60-day public-repo cron auto-disable like GitHub Actions). Guarded so GitHub Actions does not duplicate GitLab jobs.
- **Heavy corpus ETL / future R2 & Release publishing:** GitHub Actions (free, unmetered on public repos).
- **Edge caching Worker:** Not in Epic 1; triggered when Supabase egress crosses **~60% of 5 GB/month** as measured by the GitLab watchdog.
- **Server escalation trigger:** Dedicated server (Fastify on Node / Hono on Workers) deferred until stateful infrastructure (e.g., Redis, log aggregation) is actually required.

---

## 3. Supabase vs Neon Re-evaluation Summary

| Criterion | Supabase Free | Neon Free (Rejected) |
|---|---|---|
| Storage | 500 MB | 0.5 GB / project |
| Egress | 5 GB / mo | 5 GB / project |
| Compute | Shared, not metered | 100 CU-hours / project (~400 hrs @ 0.25 CU) |
| Projects | 2 (prod + staging) | 100 (10 branches each) |
| Idle behaviour | Paused after ~7 days low activity (mitigated by GitLab weekly cron) | Scale-to-zero after 5 min |
| Client API maturity | PostgREST, GA | Data API, Beta |
| Failure mode | Unpopularity pause (solved by cron) | Popularity wall — compute suspended until next billing period |

Both are plain Postgres, keeping migration feasible within a sprint per P6. Revisit trigger: if Neon Data API reaches GA, re-run the comparison.

---

## 4. Cost & Limits Table (P2 / P3)

Projected usage @ 1k MAU (estimate from ADR-003 §4.2, **UNVERIFIED measurement** — refine with real telemetry in C18): ~2 KB gzipped per 10-result response × ~3 req/lookup (300 ms debounce + 1-char CJK / 2-char Latin guard) × 10 lookups/day ≈ **1.8 MB/user/month** → **~1.8 GB/month egress @ 1k MAU** (breaks ~5 GB free ceiling around ~2,000–3,000 MAU without edge caching).

| Service | Used for | Free-tier ceiling (verified date) | Projected usage @ 1k MAU | Headroom | Behaviour at the ceiling | Exit cost |
|---|---|---|---|---|---|---|
| **Cloudflare Pages** | Static SPA PWA hosting (`apps/web/dist`) | 500 builds/mo · 20,000 files · 25 MiB max/file *(2026-09-09)* | ~30–60 builds/mo · <200 files | High (>8x builds) | Capped; no surprise bill | Trivial (<1 hour; static bundle + `_redirects` to any host) |
| **Supabase Free** | Postgres DB, `search_dictionary` RPC, `entry_reports`, `search_analytics`, `health_ping` | 500 MB DB · 5 GB egress · 50K MAU · 2 projects *(2026-09-09)* | ~100–250 MB DB (`UNVERIFIED` exact after CVDICT load) · ~1.8 GB/mo egress *(est.)* · 2 projects | ~2.7x egress (60% alert at 3 GB) | Pauses after ~7 days low activity (restorable within 1 yr); capped at egress limit, no surprise bill | Low (standard Postgres SQL + `supabase-js` behind `DictionaryRepository`) |
| **GitLab Free CI** | Weekly C3 keep-alive / egress watchdog + protected Supabase migrations | 400 compute min/mo · 5 users/top-level group · 10 GiB storage *(2026-09-09)* | ~5–20 min/mo | High (>20x) | Capped; pipelines pause until next month | Trivial (plain YAML + shell/CLI) |
| **GitHub Actions** | Public repo checks + future E1/1.5 corpus builds & releases | Free, unmetered on public repos; 2,000 min/mo Free-plan private *(2026-09-09)* | Low (CI checks + occasional corpus builds) | Unmetered (public repo) | Capped on private repos | Trivial (standard scripts) |
| **Cloudflare R2** *(Epic 1.5)* | Corpus shards & deltas | 10 GB-month · 1M Class A · 10M Class B · egress free *(2026-09-09)* | 0 in Epic 1; Epic 1.5: <100 MB stored | High | Capped; no surprise bill | Low (S3-compatible; named swap target: GitHub Releases) |
| **GitHub Releases** *(swap target)* | Escape hatch for corpus shards/deltas | 2 GiB/file · 1,000 assets/release · no documented total-size/bandwidth limit *(2026-09-09)* | 0 in Epic 1 | High | N/A (document any policy change) | Trivial |
| **Cloudflare Workers** *(deferred @ 60% egress)* | Edge cache proxy in front of `search_dictionary` | 100k req/day · 10 ms CPU/invocation · subrequests unbilled *(2026-09-09)* | 0 in Epic 1; ~1k req/day @ 1k MAU | High | Capped, daily reset | Low |
| **Vercel Hobby** *(not selected)* | Alternative SPA host (fallback only) | 1M invocations · 1M edge req · 4 CPU-hrs · 360 GB-hrs · 100 deploys/day *(2026-09-09)* | 0 | N/A | Feature pauses ~30 days; non-commercial ToS restriction | Trivial |
| **Neon Free** *(rejected)* | Alternative Postgres | 0.5 GB · 100 CU-hrs · 5 GB egress · 100 projects · 60K MAU *(2026-09-14)* | 0 | N/A | Compute suspended until next billing period | Low (plain Postgres) |
| **Sentry Free** *(deferred)* | Client error tracking | 5k errors · 5M spans · 50 replays · 30-day retention · 1 seat *(2026-09-14)* | 0 in Epic 1 | N/A | Capped | Trivial |

> **Cost check (P1):** Total recurring cost = **$0/month**, no card on file. No free tier above fails into a surprise bill.

---

## 5. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Supabase pauses after ~7 days idle, breaking search | GitLab CI weekly schedule pings `health_ping` RPC and checks egress (C3). Watchdog owner account + dormant-project risk tracked. |
| Egress approaches 5 GB/mo (~2k–3k MAU) | 1-char CJK / 2-char Latin + 300 ms debounce + `AbortController`. Watchdog warns at 60% (3 GB) to deploy Cloudflare Worker edge cache. |
| Unverified CVDICT definitions mislead learners | Strict E3 invariant: `is_verified === false` completely suppresses cognate/false-friend verdict card and shows amber `Chưa kiểm duyệt` banner. |
| Browser storage eviction (for Epic 1.5) | Web shards treated as disposable cache; `navigator.storage.persist()` requested where supported; Safari 7-day script-data eviction requires empirical iOS test before Epic 1.5. |
| Offline promise mismatch | UI clearly communicates search requires network in Epic 1 while Sổ tay, history, and app shell work offline. |

---

## 6. Consequences & Exit Strategy (P6)

- **Positive:** Zero-cost web-first delivery, fast iteration with Vite + React 19 + Tailwind v4, real-world search analytics immediately feeding the E3 review queue, clean separation of domain logic in `packages/dictionary-core`.
- **Negative / Accepted Trade-offs:** Search latency is network-bound (100–500 ms on Vietnamese mobile networks vs <5 ms local) and search is unavailable offline until Epic 1.5.
- **Exit Cost:** All core data lives in standard Postgres SQL and portable files (`CC-CEDICT`/`CVDICT`/JSON/CSV). Frontend accesses data exclusively through `DictionaryRepository` (`packages/dictionary-core` / app adapter). Moving SPA hosting off Cloudflare Pages or DB off Supabase requires config/migration work, not a rewrite.

---

## 7. Open Items for Follow-Up

- Empirical egress measurement once live traffic exists (replaces §4 estimate, C18).
- Empirical Safari iOS test for `navigator.storage.persist()` vs 7-day ITP eviction before Epic 1.5.
- Service worker update prompt & cache versioning polish (C16).
- R2 shard layout, manifest format, and GitHub Releases swap-target runbook (C15).
- HSK 3.0 upstream (`GF 0025-2021`) licence sign-off by `sc-po` (see `docs/arch/corpus-licences.md`).
