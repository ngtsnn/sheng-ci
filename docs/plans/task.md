# Epic 1 (Dictionary) Clean-Up & Implementation Tracker

| Step | Owner | Scope | Status | Verification |
|---|---|---|---|---|
| 0. Branch & deps | coordinator | `feat/epic1-foundation-and-core`, `pnpm install` | done | `pnpm install` OK (18.9s) |
| 1A. Tech Lead Docs & ClickUp | subagent-1A | `docs/arch/*`, `AGENTS.md`, ClickUp docs/tasks | done | ClickUp pages updated, 8 done, 5 archived |
| 1B. `@sheng-ci/dictionary-core` | subagent-1B + fixer-1A + fixer-2A | `packages/dictionary-core/**` | done | 36/36 tests, 0 TS errors |
| 1C. Theme & i18n upgrades | subagent-1C | `packages/theme/**`, `packages/i18n/**` | done | 3/3 tests, 0 TS errors, AA contrast OK |
| 1D. Supabase, Corpus ETL & CI | subagent-1D + fixer-1B | `supabase/**`, `scripts/corpus/**`, `.gitlab-ci.yml` | done | 11/11 tests, 0 TS errors |
| 1R. Wave 1 Review & Fix | code-reviewer + 2 fixers | Fixed 2 CRITICAL, 1 HIGH, 8 MEDIUM, 6 LOW | done | Pushed `116b68c` |
| 2.0. Vite PWA Shell | coordinator | Replaced Next.js in `apps/web` with Vite + React 19 PWA | done | `vite build` + SW/manifest OK |
| 2A. Search & D5/D9 States | subagent-2A + fixer-2B | `apps/web/src/features/search/**` | done | 11/11 tests, 0 lint warnings |
| 2B. Word Detail & Character View | subagent-2B + fixer-2B | `apps/web/src/features/word-detail/**`, `character-view/**` | done | 18/18 tests, 0 lint warnings |
| 2C. Notebook & Report Error | subagent-2C + fixer-2A | `apps/web/src/features/notebook/**`, `reports/**` | done | 13/13 tests, 0 lint warnings |
| 2D. App Shell & D10 Attribution | subagent-2D + fixer-2A + fixer-2B | `apps/web/src/features/shell/**`, `settings/**`, `App.tsx` | done | 3/3 tests, 0 lint warnings |
| 2R. Wave 2 Review, Fix & PRs | 2x code-reviewer + 2 fixers | 94/94 tests, 0 TS/lint errors, ClickUp D1–D10 complete | done | Pushed `feat/epic1-pwa-dictionary-ui` |
