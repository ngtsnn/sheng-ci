# Epic 1 (Dictionary) Clean-Up & Implementation Tracker

| Step | Owner | Scope | Status | Verification |
|---|---|---|---|---|
| 0. Branch & deps | coordinator | `feat/epic1-foundation-and-core`, `pnpm install` | done | `pnpm install` OK (18.9s) |
| 1A. Tech Lead Docs & ClickUp | subagent-1A | `docs/arch/*`, `AGENTS.md`, ClickUp docs/tasks | done | ClickUp pages updated, 8 done, 5 archived |
| 1B. `@sheng-ci/dictionary-core` | subagent-1B + fixer-1A | `packages/dictionary-core/**` | done | 34/34 tests, 0 TS errors |
| 1C. Theme & i18n upgrades | subagent-1C | `packages/theme/**`, `packages/i18n/**` | done | 3/3 tests, 0 TS errors, AA contrast OK |
| 1D. Supabase, Corpus ETL & CI | subagent-1D + fixer-1B | `supabase/**`, `scripts/corpus/**`, `.gitlab-ci.yml` | done | 11/11 tests, 0 TS errors |
| 1R. Wave 1 Review & Fix | code-reviewer + 2 fixers | Fixed 2 CRITICAL, 1 HIGH, 8 MEDIUM, 6 LOW | done | All Wave 1 checks green |
| 2.0. Vite PWA Shell | coordinator | Replace Next.js in `apps/web` with Vite + React 19 PWA | in_progress | pending |
| 2A. Search & D5/D9 States | subagent-2A | `apps/web/src/features/search/**` | pending | pending |
| 2B. Word Detail & Character View | subagent-2B | `apps/web/src/features/word-detail/**`, `character-view/**` | pending | pending |
| 2C. Notebook & Report Error | subagent-2C | `apps/web/src/features/notebook/**`, `reports/**` | pending | pending |
| 2D. App Shell & D10 Attribution | subagent-2D | `apps/web/src/features/shell/**`, `settings/**`, `App.tsx` | pending | pending |
| 2R. Wave 2 Review, Fix & PRs | 2x code-reviewer + fixer | Full suite + 2 reviews + fixes + ClickUp + push branch 2 | pending | pending |
