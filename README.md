# Sheng Ci

**Sheng Ci** (生词, "new words") — a Chinese-language learning app for non-native speakers.

pnpm monorepo: two apps, shared packages.

```
apps/
  mobile/     Expo (React Native + expo-router) — iOS / Android / web
  web/        Next.js — backend (route handlers) and web surface
packages/
  theme/      @sheng-ci/theme    design tokens, AppThemeProvider, useAppTheme
  i18n/       @sheng-ci/i18n     locales + createI18n / resolveLanguage
  api/        @sheng-ci/api      createApiClient (axios) + createQueryClient (TanStack Query)
  tsconfig/   @sheng-ci/tsconfig shared tsconfig bases
```

Shared packages contain only code with no `react-native` or `expo-*` import. Anything
platform-specific (device locale, env vars, navigation) is injected by the app that owns it.

## Get started

```bash
pnpm install

pnpm mobile          # expo start        (or: pnpm mobile:ios / pnpm mobile:android)
pnpm web             # next dev on http://localhost:3000

pnpm typecheck       # tsc --noEmit in every workspace
pnpm lint
pnpm build           # every workspace's `build` (web: next build; mobile: expo export for ios+android)
```

## Building

| Command | What it produces | Needs |
|---|---|---|
| `pnpm web:build` | `apps/web/.next` — Next.js production build | Node only |
| `pnpm mobile:build` | `apps/mobile/dist` — Hermes JS bundles + assets for iOS and Android (`expo export`). This is the artifact for OTA updates and the CI smoke test that Metro can bundle the monorepo. | Node only |
| `pnpm --filter @sheng-ci/mobile build:web` | `apps/mobile/dist` — static web export | **Currently fails**: `NativeTabs` in `src/app/_layout.tsx` renders SF Symbols, which has no web implementation (`expo-font.renderToImageAsync`). Needs a web-specific layout before the RN web target is usable. |
| `pnpm --filter @sheng-ci/mobile expo:prebuild` | `apps/mobile/ios`, `apps/mobile/android` (gitignored) native projects | Node; CocoaPods for iOS |
| `pnpm --filter @sheng-ci/mobile build:ios` | Release build on a simulator/device (`expo run:ios`) | Xcode |
| `pnpm --filter @sheng-ci/mobile build:android` | Release build on an emulator/device (`expo run:android`) | Android SDK |

Installable, distributable binaries (`.ipa`, `.aab`) are **not set up**. The two routes are EAS Build
(cloud, needs an Expo account; free-tier limits must be verified before relying on it) or running
`prebuild` + the native toolchain on a CI runner. Either way iOS distribution needs an Apple Developer
account ($99/yr), which is a paid dependency to escalate under AGENTS.md P4 — not a config change.

Run a single workspace directly with `pnpm --filter @sheng-ci/mobile <script>`.

## Adding shared code

1. Create `packages/<name>/` with a `package.json` named `@sheng-ci/<name>`, `"main": "./src/index.ts"`,
   and a `tsconfig.json` extending `@sheng-ci/tsconfig/react-library.json`.
2. Declare `react` (and any other framework) as a **peerDependency** — the app supplies the copy.
3. Add `"@sheng-ci/<name>": "workspace:*"` to each consuming app, and to `transpilePackages`
   in `apps/web/next.config.ts` (Metro reads TS source directly; Next needs to be told).

## Team

How the agent team works, the cost principles, and the ClickUp source of truth are in
[AGENTS.md](AGENTS.md). Team artifacts live under [docs/](docs/README.md).
