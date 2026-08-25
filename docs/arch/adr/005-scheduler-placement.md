# ADR 005 — Scheduler placement: client-authoritative, server is an opaque log (ratifies OQ-8)

**Status:** Accepted — **ratifies BA OQ-8 and PRD §5.11 / OQ-8**
**Date:** 2026-08-25
**Owner:** `@sc-tech-lead`
**Reversibility:** **Asymmetric, and the asymmetry is the argument.** Adding server-side scheduling *computation* later is cheap — the identical package runs in Node. Making the server *authoritative* later is expensive and would break NFR-4. We are choosing the direction that stays open.

---

## Context

BA §6 specifies the scheduler as a pure, deterministic, versioned, replayable, total function and explicitly leaves placement to me (OQ-8). The PRD takes a product position — client-authoritative, server as sync log (§5.11, OQ-8) — and routes ratification here.

## Options considered

| Option | Verdict |
|---|---|
| **Client-authoritative; server stores an append-only, content-opaque log** | **Chosen** |
| Server-authoritative with a client cache | Rejected |
| Server-authoritative with a client fallback scheduler for offline | Rejected — worst of both |
| Client-authoritative with server-side *validation* replay | **Adopted for v1.1**, not v1 |

## Decision

### The scheduler runs on the device. Always. There is no server scheduler in v1 or v1.1.

Three reasons, in descending order of force.

**1. A server scheduler does not remove the need for a client scheduler — so you get two.**
NFR-4 requires a complete session with zero network calls. A learner on the Piccadilly line must grade a card and see the next one. Therefore the client must be able to schedule. A server scheduler is therefore not an *alternative* to a client scheduler, it is an *addition*: two implementations of one pure function, in two languages, which must agree bit-for-bit or the learner sees a card twice — or, worse, does not see one they should. That is the single most expensive shape this system could take, and it buys nothing the log does not already buy.

**2. It does not fit inside NFR-2.**
Grade → next card is 150 ms p95, and that budget already spends ~25 ms on the durable write (ADR-002). A synchronous round trip is 80–150 ms p95 on 4G in good conditions, unbounded in a tunnel, and captive portals make it hang rather than fail (BA §8.3). There is no version of this that fits.

**3. What people actually want from a server scheduler, we get elsewhere.**
- *Cross-device consistency* — solved by replay over the merged log (ADR-003), not by centralisation. Replay is strictly better: it is correct even when both devices were offline, which a central scheduler is not.
- *Parameter optimisation* — needs a server **optimiser**, not a server **scheduler**. The optimiser is a batch job that reads history and emits a new content-addressed `params_id` (ADR-003); the scheduling itself still happens on device with those weights. v2, per PRD §4.5.
- *Anti-cheat / integrity* — not a concern for a single-player study app.

### The scheduler as a module

`packages/scheduler`, wrapping `ts-fsrs` (FSRS-6, MIT — [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)).

```ts
export const SCHEDULER_VERSION: string;   // build-time hash of this package's sources

export interface CardState {              // all reals quantised to 1e-4
  state: 0|1|2|3;                         // NEW | LEARNING | REVIEW | RELEARNING
  stability: number | null;
  difficulty: number | null;
  reps: number; lapses: number;
  learningStep: number | null;
  dueAtMs: number; lastReviewMs: number | null;
}

export function schedule(input: {
  state: CardState;
  rating: 1|2|3|4;
  reviewedAtMs: number;                   // passed in. Never read from a clock.
  elapsedDays: number;                    // caller-computed, >= 0
  params: FsrsParams;                     // the 21 weights + desired retention, content-addressed
  cardId: Uint8Array;                     // fuzz seed input — see below
}): CardState;

export function retrievability(s: CardState, atMs: number, p: FsrsParams): number;

export function replay(
  initial: CardState, events: Event[], paramsById: Map<string, FsrsParams>
): CardState;
```

### The five rules that make BA §6 true rather than aspirational

**Pure.** No `Date.now()`, no `Math.random()`, no `Intl`, no I/O, no imports outside `ts-fsrs`. Enforced, not requested: an ESLint `no-restricted-globals` rule on the package, plus a Jest environment that deletes `Date` and `Math.random` from the module scope so a violation is a test failure rather than a code review miss.

**Deterministic.** The fuzz (`±5%` jitter, pedagogy §1) is `f(card_id, reps)` via a fixed hash, never `Math.random()`. A random fuzz is unreplayable, and an unreplayable fuzz breaks every equality assertion in ADR-003. Plus the quantisation rule (ADR-003) at every state boundary.

**Versioned.** `SCHEDULER_VERSION` is *generated* from a content hash of the package sources at build time; CI fails if the committed constant disagrees. Combined with ADR-001's OTA rule, it is not possible to ship a behaviour change under an old version number by accident.

**Replayable.** `replay()` is the same fold ADR-003 defines, and it is the *only* way card state is ever produced. The materialised `card` row is written by applying `schedule()`; the fsck job proves the two agree.

**Total.** Defined for a brand-new card, for a card 400 days overdue, and for every rating including ratings the current UI cannot emit (2 and 4, since the advanced 4-button setting exists and the log stores 1–4 regardless).

### Cross-implementation determinism: the golden fixtures

A committed `fixtures/fsrs6-golden.jsonl` of **10,000 cases** — `(state, rating, elapsedDays, params) → expected CardState` — generated once from `py-fsrs` and asserted in CI on **both Hermes and Node**. This is what protects us from:

- a `ts-fsrs` upgrade quietly changing behaviour without a version bump,
- Hermes and V8 libm differences (caught by the quantisation rule, *proved* by the fixtures),
- a future Rust or Kotlin port drifting.

Any fixture change is a `SCHEDULER_VERSION` bump and a review-blocking diff.

### Where the server does compute, later

| Release | Server role |
|---|---|
| **v1** | None. Auth + object storage for opaque encrypted chunks (ADR-006). Zero domain logic. |
| **v1.1** | Optional *validation* replay: run the identical `packages/scheduler` in Node over a merged log to detect client divergence, and to hand a brand-new device a state snapshot so it does not replay 55,000 events on first sync. Advisory, never authoritative. |
| **v2** | The FSRS optimiser (`fsrs-rs` or `py-fsrs`), emitting new `params_id` rows. Still not a scheduler. |

## Consequences

**Good**
- One implementation of the one function that must be right.
- Offline is the default path, not the fallback path — the code that runs on a train is the same code that runs everywhere.
- NFR-2 has no network term in it at all.
- A future server replay is a `pnpm add @shengci/scheduler` away.

**Bad / accepted**
- A bug in the scheduler ships to devices and cannot be hot-fixed server-side. Mitigated by: the golden fixtures, the fsck job, the fact that state is recomputable from the log (so a bad scheduler version's effects can be *undone* by replaying under a corrected version), and `expo-updates` for a fast client rollout **with a version bump**.
- Clients on different app versions may briefly hold different `SCHEDULER_VERSION`s. This is fine and is why the version is on every event: a replay uses the version each event was produced under, not the current one.
- We must resist the recurring suggestion to "just compute it on the server, it's easier". It is easier exactly once, and expensive every day after.
