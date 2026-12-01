# HANDOFF: Ponderis

## Phase 2: server-side finney reader behind the adapter seam

**Goal:** `ADAPTER_MODE=real` makes `getAdapter().readLive(netuid)` read `SubtensorModule` storage from finney on the server, exposed at `GET /api/subnets/[netuid]/live`. The workbench asks that route first, falls back to the browser read, then to the cached or bundled snapshot, and says in words which one it shows.

**Status:**
- Slice 1 (config, error codes, schemas): done. `lib/config.ts` is the only reader of `process.env`. `lib/errors.ts` has `ErrorCode`, `ChainReadError`, `HINTS`, `toFailure`. `lib/schemas.ts` has `netuidParamSchema`, `snapshotSchema`, `liveResponseSchema`. `ApiResult` failures are now `{ ok: false, error, hint }`; `LiveRead` added. `app/api/subnets/[netuid]/route.ts` parses with `netuidParamSchema.safeParse` first.
- Slice 2 (shared reader, real adapter, live route): code done, not run. `lib/chain/decode.ts` and `lib/chain/read-snapshot.ts` hold the reader; the storage calls are unchanged from Phase 1. `readSnapshotWithRetry` tries `RPC_PRIMARY`, then retries once on `RPC_FALLBACK` (loop bound `RETRY_COUNT + 1`; `not_found` is not retried). `lib/adapter.real.ts` and `app/api/subnets/[netuid]/live/route.ts` are new. `next.config.ts` adds `serverExternalPackages: ["@polkadot/api"]`. Whether the server read returns a real snapshot is unverified until the runner runs `npm run proof` or someone opens the route.
- Slice 3 (workbench): done. Server route first (with an `AbortController` timeout of 60 s), then the browser read, then the cache. The message is picked by switching on the error code. It shows one source line (server, browser, bundled sample, or last live read kept in this browser) and one adapter mode line.
- Slice 4 (Vitest): done, not run. 5 engine cases, 7 decode cases, 8 schema cases (counting `it.each` rows).
- Slice 5 (proof, live contract, docs): done, not run. `scripts/proof.ts`, `.farm-live.json`, README Proof section with both marker pairs, Quickstart, the "How it uses Bittensor" bullet, and the stack line.

**Decisions:**
- `readLive` is real in real mode. `listSubnets`, `getSnapshot` and `listRuns` in `realAdapter` still delegate to `fakeAdapter`. They are the bench samples (labelled "Bundled sample"), and keeping them local means no network call happens at build time (`generateStaticParams`) or on every page render.
- `.farm-live.json` has empty `requiredEnv` because the real path uses the public, keyless finney RPC: there is no secret to configure.
- `serverExternalPackages: ["@polkadot/api"]`: the server route loads `@polkadot/api` from `node_modules` at runtime instead of bundling it, which keeps its wasm crypto and websocket code intact. It is still only reached through a dynamic `import()`, so no bundle imports it at module top level.
- `maxDuration = 60` is a literal in the route file, because Next reads route segment config statically. A comment points to `LIVE_ROUTE_MAX_SECONDS`.
- `lib/config.ts` holds no secret, so the workbench imports the three timeout constants from it. No `"use client"` file imports a module that reads a secret, because no secret exists in this codebase.
- The workbench skips the browser read after `not_found` (the browser would get the same answer) and goes straight to the cached or bundled snapshot.
- A cached live snapshot shown after both reads fail says "Last live read kept in this browser, block #X: finney did not answer this time.", since neither the server line nor the browser line would be true for it.
- `toFailure` never passes provider text through. `ChainReadError.message` keeps the detail for server-side debugging only, and logs carry codes, ids, counts and durations.
- The proof table prices at kappa 0.50 and 0.60 explicitly (`summarize(snap, { params: { kappa } })`), so the column headers are exact even when the chain's kappa is 32767/65535. Spearman and L1 come from the chain's own hyperparameters, because `summarize` runs the accuracy epoch on `snap.params`.
- DEMO.md "Data honesty" and the CLAUDE.md stack lines were updated to describe the server read.

**Failed attempts:** none. No command was run, so build or runtime errors are still possible. In particular, `@polkadot/api` under the Next server runtime has not been exercised yet.

**Files changed:** lib/config.ts (new), lib/errors.ts (new), lib/schemas.ts (new), lib/chain/decode.ts (new), lib/chain/read-snapshot.ts (new), lib/adapter.real.ts (new), app/api/subnets/[netuid]/live/route.ts (new), vitest.config.mts (new), tests/yuma.test.ts (new), tests/decode.test.ts (new), tests/schemas.test.ts (new), scripts/proof.ts (new), .farm-live.json (new), .farm-commits.json (new), lib/types.ts, lib/brand-files.ts, lib/adapter.ts, lib/subtensor.ts, app/api/subnets/[netuid]/route.ts, app/subnets/[netuid]/page.tsx, components/collusion-workbench.tsx, next.config.ts, package.json, .env.example, README.md, DEMO.md, CLAUDE.md, HANDOFF.md.

**Commands run:** none, the runner runs them. Test commands: `npm test` and `npm run proof`.

**Open questions:**
- Do the bench commit-reveal flags for SN 8, 19 and 27 (all `false` in `lib/data/seed.ts`) match live commit-reveal state on finney? Check taostats.io/subnets before trusting the proof Spearman for them.
- Is root TAO stake times `TaoWeight` needed? Judge it from the proof table: Spearman below 0.95 on 2 of 3 netuids points that way.
- Engine edge case, needs a `lib/yuma.ts` change (asking first): when a coalition holds less than kappa and the honest remainder also holds less than kappa, every miner column gets consensus 0. Incentive is then all zero, and `rankOf` gives the target rank 1, so `priceCollusion` accepts that coalition as a takeover. Example: stakes 0.45 / 0.30 / 0.25, goal top 2, kappa 0.60. Coalition {0} "wins" with 45%, while at kappa 0.50 the price is 75%, so the price falls as kappa rises. Proposed fix: in `priceCollusion`, require the target's incentive to be above 0 before accepting a rank. The engine test fixture avoids this case on purpose.
- Possible storage name mismatch (not changed this phase): `lib/chain/read-snapshot.ts` reads `Weights`, `Bonds`, `Incentive`, `Dividends` and `LastUpdate` keyed by `netuid`. Newer subtensor runtimes key some of these by `NetUidStorageIndex` (mechanism-aware). For mechanism 0 the index equals the netuid, so this should hold, but `upstream_error` or `parse_failure` rows in the proof table would point here first.

**Next best step:** Web Worker engine, then the spring price gauge (kit interaction 2), then accuracy work driven by the proof table.

---

## Phase 1: walking skeleton on the adapter seam

**Goal:** Phase 1 seams. DEMO.md contract, adapter seam (`ADAPTER_MODE=fake|real`), typed API stubs, tokens enforced, error, loading and empty surfaces. No new features.

**Status:**
- Slice 1 (contracts): done. `DEMO.md` (start route `/`, seven steps, each naming its route file) and `CLAUDE.md`.
- Slice 2 (typed core and adapter): done. `lib/types.ts`, `lib/data/seed.ts`, `lib/data.ts` shim, `lib/adapter.ts`, `scripts/seed.ts`, `package.json` (`seed`, `tsx`), `.env.example`.
- Slice 3 (API stubs): done. `app/api/subnets/route.ts`, `app/api/subnets/[netuid]/route.ts`, `app/api/runs/route.ts`.
- Slice 4 (pages through the adapter): done. All four pages call `getAdapter()`. The workbench takes `initialSnapshot` and shows "No snapshot for SN n yet" with a live-read button when it is null.
- Slice 5 (surfaces): done. Four `loading.tsx` files through `components/page-skeleton.tsx`, new `error.tsx` and `not-found.tsx`, title template `%s | Ponderis`, `overflow-x-auto` on the subnet table, the kappa staircase and the engine vs chain bars, OG colors moved to `lib/og-colors.ts`, README seed sentence and tech stack line.
- Not verified by the agent: `npm install`, `npm run build`, `npm run seed`. The agent could not run commands.

**Decisions:**
- `ADAPTER_MODE=real` returns `fakeAdapter` until Phase 2 adds the server-side finney reader. Samples keep `source: "sample"`, so nothing is mislabelled as live.
- `lib/data.ts` is a re-export shim (`export * from "./data/seed"; export type * from "./types";`). `lib/subtensor.ts` still imports `Snapshot` through it; left untouched to keep the live path byte-identical.
- `lib/data/seed.ts`, `lib/summary.ts` and `lib/types.ts` use relative imports so `tsx scripts/seed.ts` works without path alias support.
- `fixtures/bench.json` holds every bench summary with its commit-reveal flag, plus each run with its recomputed summary.
- `app/api/subnets/[netuid]` returns 400 with `ok: false` for a non-integer or out-of-range netuid, and 404 with the spec's message when no sample exists.
- Activity entries now carry a "Bundled sample" badge, since every seeded run is a sample.
- `components/page-skeleton.tsx` is a small shared component so the four loading files stay one line each.
- `lib/og-colors.ts` also holds the coral glow as an rgba string, so `app/opengraph-image.tsx` carries no raw color at all.

**Failed attempts:** none.

**Files changed:** DEMO.md, CLAUDE.md, HANDOFF.md, README.md, package.json, .env.example, .farm-commits.json, lib/types.ts, lib/data/seed.ts, lib/data.ts, lib/summary.ts, lib/adapter.ts, lib/og-colors.ts, scripts/seed.ts, app/api/subnets/route.ts, app/api/subnets/[netuid]/route.ts, app/api/runs/route.ts, app/page.tsx, app/subnets/page.tsx, app/subnets/[netuid]/page.tsx, app/activity/page.tsx, app/layout.tsx, app/error.tsx, app/not-found.tsx, app/loading.tsx, app/subnets/loading.tsx, app/subnets/[netuid]/loading.tsx, app/activity/loading.tsx, app/opengraph-image.tsx, components/collusion-workbench.tsx, components/subnet-table.tsx, components/page-skeleton.tsx.

**Commands run:** none, the runner runs them.

**Open questions:**
- `fixtures/` is not in `.gitignore`. Should `fixtures/bench.json` be committed as the interop artifact, or regenerated on demand?
- The rail CTA still points at `/subnets/8`. Should it follow the cheapest takeover on the bench instead?

**Next best step:** Phase 2 adds the server-side real adapter, Vitest and `npm run proof`.

---

You are picking up a working Next.js scaffold. Read this file, then `IDENTITY.md`, then start on the Mission list in order. Keep `npm run build` green after every change.

## 1. Context

**Product:** Ponderis. It replays Yuma Consensus on a Bittensor subnet's live weights in the browser, compares the result with the chain, and calculates how much validator stake a coalition needs to push one miner into the top ranks.

**Plain pitch:** A team running a reward network usually learns how well its rules hold up against a small cheating group only after going live. With Ponderis you type the network's number, and the page pulls the real votes and who earns what right now. Pick one participant and one click answers "how many would have to cooperate to push this one to the top unfairly?". Tighten the rule with the sliders, watch the price rise, and send the result to your team as a link.

**Hackathon:** 2026 Bittensor Global Hackathon (HackQuest, organised by Federation). Online, solo allowed.
**Final deadline:** 12 January 2027, 23:59 UTC+8 (15:59 UTC).
**Checkpoints:** project proposal by 6 December 2026 (Checkpoint #1), working prototype by 22 December 2026 (Checkpoint #2).
**Target track:** Developer Tools & Infrastructure (1st $1,500, 2nd $1,000, 5 community prizes of $100 decided by platform voting). Select this track explicitly in the proposal and submission form.

**Track 2 judging:** Practical utility and impact 25%, Technical execution and reliability 25% (testing, security, error handling count), Developer experience 15%, Interoperability and extensibility 15%, Problem relevance 10%, Originality 10%.

**Verified submission requirements:**
- Project name, short description, chosen track
- Open source GitHub repo with setup instructions and technical docs
- Working prototype or proof of concept
- Demo video or live walkthrough of the core features (the builder records it and adds the link to the form; do not add a video line to the README)
- Short pitch deck or written go-to-market summary
- Pre-existing code is allowed only if declared in README and form; only hackathon-period work is judged
- Testnet NetUID is required for Track 1 only, not for us

## 2. Current state

Identity: see IDENTITY.md (direction D3, structure S4, archetype L6, kit K4)

D3 conservatory palette, Instrument Serif (display) and Instrument Sans (body), soft 0.375rem radius, M1 rise entrance (`ponderis-rise` keyframes), K4 spring kit.

**Routes (S4 app-shell, all reachable from the rail):**

| Route | File |
| --- | --- |
| `/` overview, welcome state from the seed | `app/page.tsx` |
| `/subnets` list with filter, search, jump to any netuid | `app/subnets/page.tsx` + `components/subnet-table.tsx` |
| `/subnets/[netuid]` workbench, the core action | `app/subnets/[netuid]/page.tsx` + `components/collusion-workbench.tsx` |
| `/activity` saved runs, recomputed on load | `app/activity/page.tsx` |

**File map:**
- `lib/yuma.ts`: the engine. `runEpoch` (consensus, clipping, incentive, bonds, dividends), `compareToChain` (Spearman, L1, drifting UIDs), `priceCollusion` (greedy coalition plus binary search on diverted weight), `kappaSweep`. Real, pure, no I/O.
- `lib/subtensor.ts`: REAL keyless finney reader. `loadLiveSnapshot(netuid, progress)` calls `@polkadot/api` against the public RPC with an archive fallback; `saveSnapshot` / `cachedSnapshot` keep the last live read in localStorage.
- `lib/data/seed.ts` (re-exported by the `lib/data.ts` shim, read through `lib/adapter.ts`): 12 bundled sample subnets (`subnets`), the seeded generator `sampleSnapshot`, `defaultTarget`, and 8 activity `runs`. The sample "chain incentive" is u16-rounded engine output and is labelled "Bundled sample" in the UI. This is the only mock, and it is a fallback, not a stand-in for the live path.
- `lib/summary.ts`: `summarize(snapshot)` turns a snapshot into the numbers cards and rows show.
- `components/app-rail.tsx`: the persistent rail (mark, Overview / Subnets / Activity, the one CTA "Price a collusion"). Collapses to a sticky top bar plus bottom nav on mobile.
- `components/subnet-deck.tsx`: K4 signature interaction 1.
- `components/collusion-workbench.tsx`: sliders, price sentence, kappa staircase chart, engine vs chain bars, weight matrix heat map, miner picker, live load, share link, JSON export.
- `components/ui/`: button, card, badge, input restyled to D3; `slider.tsx` added.
- `components/leaf-rule.tsx`: gold leaf divider.
- `public/logo.svg`, `app/icon.svg`: balance-scale mark. `public/illustrations/scene-1..3.svg`: scene slots on `/`, `/subnets`, `/activity`. `app/opengraph-image.tsx`: OG card.

**Kit signature interactions:**
1. SHIPPED: throwable subnet deck on `/` (`useDrag` velocity feeds `useSpring`). The top card drives the collusion price panel next to it. Previous / Next buttons and arrow keys are the non-pointer path; `touch-action: pan-y` is set; reduced motion skips the throw animation.
2. TODO: a spring-driven gauge for the collusion price on the workbench that overshoots and settles whenever kappa, bonds penalty or the target changes.
3. TODO: pointer-following tilt or magnetic pull on the rail CTA or on the price sentence card.

**One-mark proof (`components/app-rail.tsx`):**

```tsx
<Link href="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
  <BrandMark size={28} />
  <span className="font-display text-2xl leading-none">Ponderis</span>
</Link>
```

**Known gaps you must not hide:** alpha-only stake weighting (no root TAO weight), no liquid alpha, no Yuma 3, mechanism 0 only, commit-reveal subnets use the last revealed weights. The live storage names in `lib/subtensor.ts` follow current subtensor source but were not verified against runtime metadata during scaffolding: verify first.

## 3. Mission (in order)

1. **Verify the live reader (1 h).** Open `/subnets/<n>?live=1` for 3 netuids with commit-reveal off. Done = block number, "Live read" badge, weight matrix filled, no console errors. If a storage name differs, fix it in `readFrom` only. If `TotalHotkeyAlpha` stake gives a low Spearman, add root stake times `TaoWeight` and record the change in README.
2. **Engine accuracy against finney (2.5 h).** Done = Spearman at or above 0.95 and L1 under 0.05 on at least 2 of the 3 test netuids, with drifting UIDs listed under the bars. Try Yuma 3 and liquid alpha as a variant switch if the gap is in the bonds or dividends. Add Vitest tests for `runEpoch` against the worked examples in the Bittensor consensus docs (Technical execution is 25%). If accuracy stays poor, show it honestly; never tune the display.
3. **Move the engine to a Web Worker (1 h).** `Float64Array` buffers, the sweep and the price computed off the main thread. Done = dragging kappa on a 256-UID subnet stays smooth.
4. **Wow moment (1.5 h), the 45 to 75 s slot of the demo.** On a real netuid, pick a near-zero miner, press "Find the cheapest collusion", read the price, drag kappa from 0.50 to 0.60 and watch it jump. Rehearse on 3 real netuids and pick the one with the most idle stake. Note: in the engine, bonds penalty moves the coalition's dividends, not the incentive price. The idea's script says the price jumps with bonds penalty; say the true thing on camera (kappa moves the price, bonds penalty moves the attackers' payoff). Ship kit interaction 2 (spring gauge on the price) here.
5. **Share link polish and saved runs (1 h).** Share already encodes netuid, kappa, bonds penalty, top N, target, live flag. Add: saving a run to localStorage and listing it at the top of `/activity` next to the seeded runs.
6. **Snapshot fallback (0.5 h).** Bundle one real live snapshot per demo netuid as static JSON in `public/snapshots/` so the demo survives a dead RPC, labelled with its block.
7. **Kit interaction 3 (0.5 h)** on the rail CTA.
8. **Docs and GTM (1 h).** README sections on engine formula mapping and limits; a one-page GTM summary (target: subnet owners, Track 1 teams, validator operators; channel: share links in subnet Discords; model: free tool, paid monitoring alerts when a hyperparameter vote lowers the takeover price). Submit Checkpoint #1 proposal before 6 December 2026.
9. **Video and deploy (1.5 h).** Follow the 90 s script below, deploy to Vercel, fill the live demo link.

**90 s demo script:** 0 to 10 s, "Subnet owners change hyperparameters by instinct. Ponderis measures how well your rule resists collusion on real chain data." 10 to 25 s, type a netuid, the weight matrix and validator stake load with the block number. 25 to 45 s, the engine runs, engine and chain bars overlap, the accuracy badges show. 45 to 75 s, pick a near-zero miner, find the cheapest collusion, drag kappa, watch the price move. 75 to 90 s, Share, open the link in a new tab, same result: "Defend your hyperparameter proposal with this link. No install, no key."

## 4. Constraints

- Next.js 15 App Router, TypeScript strict, Tailwind v4 (no tailwind.config), deploys to Vercel: no custom server, no runtime file writes.
- `IDENTITY.md` is law for every color, font, route, layout and animation. Colors only via tokens in `app/globals.css`; no raw hex in components. Radius 0.375rem everywhere. The rail holds the only primary CTA; no marketing hero; no header nav.
- Every interactive element goes through `components/ui/`. Kit imports only in `"use client"` files. Respect `prefers-reduced-motion`.
- Copy: English, no em or en dashes, no double hyphen dashes, no AI-cliche vocabulary (seamless, leverage, robust, unlock and friends), human tone, real numbers.
- Never present sample data as live. Every snapshot shows its source and block.
- Scope discipline: if something threatens the deadline, cut scope (Yuma 3 variant first, then interaction 3) rather than polish.
- Run `npm run build` after every change and keep it passing.

## 5. Definition of done

- Deployed on Vercel at https://ponderis.vercel.app, README live demo link correct.
- A live netuid loads from finney, the accuracy badges show real numbers, the collusion price updates as sliders move.
- The 90 s demo flow works end to end, with the bundled samples as fallback; wow moment rehearsed on 3 real netuids.
- All three K4 interactions exist. Vitest engine tests pass. GTM summary written. Track 2 selected in the submission form.
