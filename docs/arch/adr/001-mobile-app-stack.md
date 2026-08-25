# ADR 001 — Mobile app stack: React Native + TypeScript + Expo (prebuild)

**Status:** Accepted
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Hard.** Re-platforming the UI is ~6–9 person-months. Mitigated by ADR-005's rule that the correctness-critical core is a platform-free TypeScript package, so a re-platform costs the UI only, not the scheduler, the log, or the data model.

---

## Context

- Mobile-first, iOS + Android, no web app in v1 (PRD §5.11).
- Offline is a hard requirement, not a degraded mode (NFR-4).
- Team is ~2.5 engineers (backlog §2) against ~75+ person-weeks of v1 work (see `docs/arch/overview.md` §8).
- The correctness-critical surface is a *pure function* (the FSRS-6 scheduler) plus an *append-only log* plus a *replay fold*. Every one of those must produce identical results on device, on a second device, and later on a server doing merge validation.
- Content is CJK text and short audio clips. There is no 3D, no camera pipeline, no heavy animation. UI performance is not the binding constraint; cold start is (see `overview.md` §5).

## Options considered

| Option | Verdict |
|---|---|
| **React Native + TypeScript, Expo prebuild (CNG), New Architecture, Hermes** | **Chosen** |
| Flutter + Dart | Rejected |
| Native twice (Swift/SwiftUI + Kotlin/Compose) | Rejected |
| Kotlin Multiplatform + native UI | Rejected |
| Capacitor / Ionic / PWA | Rejected |

### Why React Native

1. **One scheduler implementation, everywhere.** `ts-fsrs` is the reference-quality FSRS-6 implementation in TypeScript, MIT-licensed, maintained by the same `open-spaced-repetition` org that publishes the benchmark the pedagogy doc cites. ([ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)) The *same package*, unmodified, runs on Hermes on device and on Node in CI and on the server when v1.1 needs merge validation. Our entire conflict-resolution story is "replay the log through the versioned scheduler" (BA §6.4, PRD OQ-8) — that story is only as strong as our confidence that two implementations agree. With one implementation there are no two implementations.
2. **Team throughput.** One codebase, one language, one test runner, one lint config, one type system spanning UI, domain, and (later) server. At 2.5 engineers this is not a preference, it is the difference between shipping and not.
3. **Boring.** RN with Hermes and the New Architecture is a decade-old, extremely widely deployed stack. Expo's prebuild flow gives us EAS Build and OTA updates without giving up native modules.
4. **The native modules we need all exist and are mature**: `op-sqlite` (JSI SQLite, ADR-002), background audio download (`expo-file-system` + platform background transfer), Keychain/Keystore, audio playback.

### Why not Flutter

Flutter renders CJK text well and has excellent cold start relative to RN. The disqualifier is the ecosystem asymmetry on the one thing that matters most: FSRS in Dart is a community port, not the reference implementation, and it would have to be kept bit-compatible with whatever runs on the server. That is a permanent, recurring correctness tax on the product's most valuable asset. RN's UI weaknesses cost us frames; Flutter's ecosystem weakness would cost us review history.

### Why not native twice

At 2.5 engineers, two UI codebases roughly 1.7× the UI cost and 2× the platform-bug surface, against a v1 that is already ~10 months. It also gives us two schedulers unless we ship a Rust core (`fsrs-rs`) via FFI — which is the KMP argument below, and loses for the same reason.

### Why not Kotlin Multiplatform

Sharing a Kotlin/Rust domain core across two native UIs is architecturally the *most* correct answer to the determinism problem. It loses on team size: we would still write and maintain two full UIs, and everything in the backlog above the domain layer would double.

### Why not Capacitor / PWA

Three hard blockers: (a) iOS evicts WebKit-managed storage under pressure, which is incompatible with NFR-3 and with a review log we have promised never to lose; (b) reliable background download of ~45 MB of audio needs platform transfer APIs; (c) a 20-card/5-minute loop with a durable fsync per grade inside a 150 ms budget is not something a webview host makes easy to reason about.

## Decision

- **React Native** with the **New Architecture** (Fabric + TurboModules) and **Hermes**.
- **TypeScript**, `strict: true`, no `any` in the domain packages (lint-enforced).
- **Expo** with **prebuild / Continuous Native Generation**. Not Expo Go — `op-sqlite` requires a dev client.
- **EAS Build** for CI builds and **EAS Update** for OTA, with one hard rule below.
- Monorepo (pnpm workspaces):
  - `packages/scheduler` — FSRS-6 wrapper. Zero I/O, zero `Date.now()`, zero React. (ADR-005)
  - `packages/domain` — log writer, replay fold, queue builder, pinyin, Unicode helpers. Zero React, zero platform imports.
  - `packages/db` — SQLite schema, migrations, queries. The only place SQL is written.
  - `apps/mobile` — React Native app. The only place React is imported.
  - `services/backup` — the v1 upload endpoint (ADR-006).
- **`packages/scheduler` and `packages/domain` must run unmodified under plain Node.** CI runs their entire test suite in Node *and* on Hermes. This is what makes the core portable and the re-platform hedge real.

### The OTA rule

`expo-updates` may **never** ship a change to `packages/scheduler` or to the replay fold in `packages/domain` without a `SCHEDULER_VERSION` bump. Enforced mechanically: `SCHEDULER_VERSION` is generated at build time from a content hash of those packages' sources, and CI fails if a committed constant disagrees with the hash. A scheduler change delivered silently over OTA would mean review events stamped with a version that does not describe the code that produced them — which permanently breaks replay auditability (pedagogy §7.1).

## Consequences

**Good**
- One language, one scheduler, one set of golden fixtures.
- The domain core is testable in milliseconds in Node, including property tests over tens of thousands of synthetic review sequences.
- If RN is ever the wrong host, the expensive part of the product survives the move.

**Bad / accepted**
- **Cold start is our worst NFR.** RN + Hermes on a low-end Android is 600–1,400 ms to JS-ready before we do any work. This is why `overview.md` §5 resets NFR-1 into two numbers with named reference devices, rather than pretending 1,000 ms p95 is achievable on a Galaxy A54.
- Hermes' `Intl` support is partial. `Intl.Segmenter` availability must be verified at build time and polyfilled if absent (ADR-007). Budget ~30 KB if the polyfill is needed.
- Two native toolchains still have to be kept green in CI, even with EAS.
- Floating-point transcendental functions (`exp`, `pow`) are not guaranteed bit-identical between Hermes' libm and V8's. Addressed by the quantisation rule in ADR-003, not by hoping.
