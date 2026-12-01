# HANDOFF: Ponderis

## Phase 7: second jury fixes and freeze

**Goal:** apply the second judge panel's ranks 1 to 4 (rank 5 is the farm's), then freeze the code. The first number on `/` is now the recorded SN 27 live read.

**Status per slice:**
- Slice 1 (stale block numbers): done. README Known limits now says "in the accuracy table above"; the mechanism designers step 1 points at the `demo-netuid` block; the 200 JSON example says `9624630`; SUBMISSION.md longer description and DEMO.md step 1 say #9,624,630 (matches `public/snapshots/sn27.json`); `lib/config.ts` comment carries no block number. Grep `9,624,542|9624542|9,624,376` hits HANDOFF.md only.
- Slice 2 (rank 1): done, not run. README "The solution" item 3 ends with the panel's sentence. SUBMISSION.md short description says "(greedy upper bound)", recounted to 204 characters. New README `## For subnet designers: kappa sweep` after `## For mechanism designers`, with a `kappa-sweep` marker pair seeded "Not run in this build: ...". `scripts/proof.ts`: `ScanRow.snap` (kept for `DEMO_NETUID` only), `SWEEP_KAPPAS`, `kappaSweepBlock` (calls `kappaSweep` from `../lib/yuma` at the demo target and goal), written by `writeBlock(readme, "kappa-sweep", ...)` inside a try/catch, summary logged.
- Slice 3 (rank 2): done, not built. `app/page.tsx`: with the recorded read, the kicker is a secondary Badge "Recorded live read, block #N", the h1 is "{n} validators with {pct} of stake lift SN 27 UID 255 into rank {r}." (share `text-primary`, tail italic), an ok/warn Badge "Spearman 1.000 vs chain Incentive", and a `variant="link"` "Price a collusion on live SN 27" to `DEMO_PATH`. The bench sentence moved below the body paragraph as "Bench sample: SN n can be taken over with x% of validator stake." with its "Bundled sample, block #N" badge. "Open it live" is gone. Without the recorded read the Phase 6 bench hero renders unchanged. DEMO.md step 1, the first README walk-through bullet and the README `/` route line describe the new order.
- Slice 4 (rank 3): done, nothing cut. README `### Use it from a script` under Quickstart: curl, the 200 and 503 shapes (moved from "How it uses Bittensor", which keeps a one-line pointer and an anchor `live-route-errors` on the route bullet), the `data` field list copied from `snapshotSchema`, a 9-line Python snippet on the export keys `engineIncentive`, `chainIncentive`, `block`, `accuracy.spearman` (all in `components/collusion-workbench.tsx:502-515`). `### What Ponderis reads from finney`: five bullets (storage, files, endpoint plus archive retry, activity cutoff rule from `lib/chain/read-snapshot.ts:147`, mechanism 0).
- Slice 5 (rank 4, NEW): done, not run. `accuracySummaryBlock` has a sixth `why` column from `whyCell` (Spearman >= 0.9995 and 0 drifting: "matches chain"; >= 0.9995 with drift: "ranking matches, N UIDs drift in value, see Known limits"; else "suspected: root stake not weighted (tao_weight), see Known limits") and the generated sentence "X of Y subnets match chain ranking exactly (Spearman 1.000); the Z that drift are explained in Known limits." README block re-seeded from the eight current values with the same rule: 6 of 8, the 2 are SN 8 and SN 51.
- Slice 6 (freeze): done. `.gitignore` has `.env*` and `!.env.example`. `process.env` keys (NEXT_PUBLIC_SUBTENSOR_RPC, ADAPTER_MODE, NEXT_PUBLIC_BRAND_FILES, PROOF_NETUIDS, all in `lib/config.ts`) are all in `.env.example`; `next.config.ts` has no `process.env.X` read. Secret grep: no hits outside HANDOFF prose. No video, ADD_VIDEO_URL or pending line in README.md or SUBMISSION.md. SUBMISSION.md section 6 lists the new README sections.

**Decisions:**
- Kicker says "Recorded live read", not "Live finney": the number comes from a file recorded by `npm run proof`.
- The h1 CTA is a link variant, not a filled button: IDENTITY L6 allows one primary CTA and it is in the rail.
- The link text hardcodes "SN 27" because `DEMO_PATH` hardcodes it too (`lib/config.ts:40`).
- "suspected:" prefixes the root stake cause: the cause is not measured, only the Spearman is.
- The sweep uses the chain's own bonds penalty (`snap.params`) and the demo target from `summarize(snap, { kappa: 0.5 })`, the same as the `demo-netuid` block.
- The Python snippet's L1 is raw over all UIDs; the README says it can differ from the app's miner-only L1.
- No new dependency, route, env variable, schema change or `lib/yuma.ts` change (ask-first answered no).

**Failed attempts:** none.

**Files changed:** README.md, SUBMISSION.md, DEMO.md, lib/config.ts, scripts/proof.ts, app/page.tsx, HANDOFF.md, .farm-commits.json.

**Commands run:** none.

**Unverified (runner):** `npm run build` (the fragment branches in `app/page.tsx`, `kappaSweepBlock` types), `npm test` 30 of 30, `npm run proof` filling `kappa-sweep`, the why column and `demo-accuracy`, the redeployed `/` and its link.

**Open questions:** root stake times `TaoWeight`, Yuma 3, liquid alpha, CSP and rate limiting: unchanged, out of scope after the freeze.

**Next best step:** runner build, test and proof, then one commit per `.farm-commits.json` entry, closing commit `faz-7: ...`, tag `v0.1-hackathon`, redeploy and open `/`.

**Round-2 fix ledger:**
- applied: rank 1 (README.md "The solution" item 3 and `## For subnet designers: kappa sweep`, SUBMISSION.md section 2, scripts/proof.ts); rank 2 (app/page.tsx, DEMO.md, README.md); rank 3 (README.md `### Use it from a script`, `### What Ponderis reads from finney`); rank 4 (scripts/proof.ts `whyCell` and match sentence, README.md `accuracy-summary`); the stale block finding (README.md, SUBMISSION.md, DEMO.md, lib/config.ts).
- declined: the "Live finney, block #..." wording (the hero number is a recording, so it says "Recorded live read"); the filled primary button (IDENTITY L6, single rail CTA); the SN 56 sweep (SN 56 is a bench sample and would mix sample and live in one table); the unhedged root stake cause (written as "suspected:").
- could-not-verify: greedy against the exhaustive minimum (stated as an upper bound, no exhaustive search exists); live RPC under load; Checkpoint submissions; track weighting.
- rebutted with file evidence: Recharts and lz-string are not in `package.json`, and the README stack line names neither. If a stack line lists them, it is in the farm's submission pack: flag it there.
- handled by the farm: rank 5, deck slide 7, quoted verbatim as given to this phase: "Rank 5 (deck): handled by the farm. You get no task for it."
- left to the builder: the demo video and the README screenshot.

**Judges' couldNotVerify and strongestObjection, one line each:**
- Product judge, "demo numbers on different blocks": every prose mention now says #9,624,630, the same block as `public/snapshots/sn27.json` and the `demo-accuracy` block (SUBMISSION.md:17, :36).
- Technical judge, greedy optimality: stated as an upper bound in README "The solution" item 3, "For mechanism designers" and SUBMISSION.md section 2; no exhaustive search (`lib/yuma.ts:211-217`).
- Technical judge, script use: curl, `data` fields and a Python check under README `### Use it from a script`.
- Accuracy objection, low Spearman rows: the `why` column and the "6 of 8" sentence come from `scripts/proof.ts` `whyCell`, and the cause is marked "suspected".
- Landing objection, sample first: `app/page.tsx` now leads with the recorded live read and its Spearman badge.

**Phase 6 verdicts:**
- rank 1 mechanism designers: re-done (greedy sentence in "The solution" item 3, kappa sweep section).
- rank 2 proof table: held (plus the why column).
- rank 4 limits and curl: re-done (curl moved under Quickstart).
- rank 5 landing: re-done (recorded live read first).
- rank 6 README top: held.

Code frozen after this phase.

---

## Phase 6: first jury fixes

**Goal:** apply the first judge panel's fix list and nothing else. On `/`, the headline number carries a "Bundled sample, block #N" badge, and one line under it gives the recorded SN 27 live read with a link into DEMO step 5.

**Status per slice:**
- Slice 1 (rank 1, mechanism designers): done. README `## For mechanism designers` after `## The solution`: three steps, active stake in two sentences, and the greedy coalition stated as an upper bound on the cheapest collusion. SUBMISSION.md section 2 has the "Longer description (if the form allows it)" paragraph (two sentences).
- Slice 2 (rank 2, accuracy table): done, not run. `scripts/proof.ts`: `drifting UIDs` column in `live-read` (12 columns, `blanks` now 10 empty cells), new `accuracy-summary` README block (netuid, block, Spearman, L1, drifting UIDs, then the first line of the `engine-tests` result), new `demo-accuracy` block written into SUBMISSION.md through `writeBlock` (guarded by `writeExistingBlock`, so SUBMISSION.md never grows a "## Proof" section). README seeded under the Live line with the eight existing `live-read` values (no drifting column yet) plus "30 of 30 tests passed (`npm test`)". SUBMISSION.md section 5 seeded with "SN 27 at block #9,624,542: Spearman 1.000, L1 0.0000 against chain Incentive."
- Slice 3 (rank 4, limits, curl, signature): done. `### Known limits` under "Try it in 60 seconds" with five bullets, each saying what the "N drifting UIDs" badge then counts, SN 8 (Spearman 0.521) named as the live case. The old "Known limits, stated plainly" sentence is deleted. "How it uses Bittensor" has the curl line, the shortened 200 JSON, the 503 `not_configured` JSON with the hint copied from `lib/errors.ts` `HINTS`, and a 10-line `ts` block with the `runEpoch` and `priceCollusion` signatures and every field of `EpochParams`, `EpochInput`, `EpochResult` and `CollusionResult` copied from `lib/yuma.ts`.
- Slice 4 (rank 5, landing): done, not built. `app/page.tsx`: secondary `Badge` under the h1 (h1 unchanged), and a muted `<p>` under the body sentence built from `import recorded from "@/public/snapshots/sn27.json"`, `snapshotSchema.safeParse`, then `summarize(parsed.data, { target: 255, topN: 5, params: { kappa: 0.5 } })`, with a `Button asChild variant="link"` "Open it live" to `DEMO_PATH`. It renders nothing when the parse fails or the coalition is empty. DEMO.md step 1 updated.
- Slice 5 (rank 6, README top): done except the screenshot. "Who it's for: a subnet owner about to vote on kappa." under `# Ponderis`; the first "Try it in 60 seconds" bullet now starts with clicking "Price a collusion" in the left rail, the deck as a second clause.

**Decisions:**
- `live=1` correction: the panel's link `/subnets/27?k=0.60&bp=1&top=5&target=255` opens the SN 27 bench sample, whose numbers differ. README uses `/subnets/27?live=1&k=0.60&bp=1&top=5&target=255` and the 0.50 baseline `/subnets/27?live=1&k=0.50&bp=1&top=5&target=255`.
- bp=1 does not change the gauge: in `runEpoch` the incentive never reads `bondsPenalty`, only the bonds do.
- The recorded SN 27 summary is computed once per server process (`recordedDemoSummary` in `app/page.tsx`), because one `priceCollusion` on 256 UIDs takes about 450 ms.
- The "Open it live" link keeps the default button size (44 px below md), like "Full history", rather than an inline height override.
- The line says "Recorded live read", because the file is a recording from `npm run proof` at block #9,624,542.
- `accuracy-summary` copies only the first line of the `engine-tests` body, so a long "Not run" reason stays one line.
- Ask-first items, all answered no this phase: no new dependency, route, env variable, schema change or `lib/yuma.ts` math change was made.

**Failed attempts:** none.

**Files changed:** README.md, SUBMISSION.md, scripts/proof.ts, app/page.tsx, DEMO.md, HANDOFF.md, .farm-commits.json.

**Commands run:** none that build, test or run the app; the agent has no build shell. One read-only file peek (the first 600 characters of `public/snapshots/sn27.json`, plus `tsconfig.json`).

**Unverified (runner):**
- `npm run build`: the 1 to 2 MB JSON import in `app/page.tsx` type-checks and bundles into the server output only (`app/page.tsx` is a server component).
- `npm test` stays at 30 of 30 (no test file changed).
- `npm run proof` rewrites `live-read` with the drifting column, `accuracy-summary` with the drifting column, and `demo-accuracy` in SUBMISSION.md.
- After the redeploy: `/` shows the badge and the recorded line; "Open it live" opens the SN 27 workbench; `curl https://ponderis.vercel.app/api/subnets/27/live` matches one of the two README shapes.

**Open questions:**
- Root TAO stake times `TaoWeight`, Yuma 3, liquid alpha: still waiting on approval before any `lib/yuma.ts` math change.
- `lib/config.ts` comment above `DEMO_NETUID` still names block #9,624,376; harmless, left for a later phase.

**Next best step:** runner build plus `npm run proof`, then the second jury round after the farm regenerates the deck for rank 3.

**couldNotVerify answers, with file evidence:**
- Spearman and L1: already in README Proof (`live-read` block) and now in `accuracy-summary` near the top of README.md.
- Recharts and lz-string: not in `package.json`; Grep finds no claim about either in README.md, SUBMISSION.md, `app/` or `components/`.
- Test count: README `engine-tests` block ("30 of 30 tests passed"), copied into `accuracy-summary`.
- Greedy optimality: stated as an upper bound in README `## For mechanism designers` (slice 1).
- Bench labels are invented sample workloads (`lib/data/seed.ts:21-32`), now badged "Bundled sample, block #N" on `/`.
- Live route latency and the production adapter mode: runner checks.
- Checkpoint #1 and #2 submissions: builder.
- Track weighting: outside the repo.

**Manual checklist for the builder:**
- [ ] Save a PNG of `/subnets/27?live=1&k=0.60&target=255&top=5` as `docs/workbench-k060.png` and reference it in README under the title (rank 6). README carries no image placeholder until then.
- [ ] Confirm the Checkpoint #1 (6 Dec 2026) and Checkpoint #2 (22 Dec 2026) submissions.

**Fix ledger:**
- applied: rank 1 (README.md, SUBMISSION.md); rank 2 (scripts/proof.ts, README.md, SUBMISSION.md); rank 4 (README.md); rank 5 (app/page.tsx, DEMO.md); rank 6 (README.md, without the screenshot)
- declined: none
- could-not-verify: the rank 6 screenshot (builder checklist above); the live route's 503 or 200 state in production (runner curl)
- handled by the farm: rank 3, deck slide 4: "\"Open SN 56 workbench\" ve \"Watch: bonds penalty slider moves price\" satırlarını sil. Yerine şunları yaz: \"Click 'Price a collusion': live SN 27, block N\", \"2 validators, 47.9% lift UID 255 to rank 2\", \"Drag kappa 0.50 to 0.60: price jumps to 67.1%\"."
- left to the builder: none from the panel; the demo video stays the builder's own recording

---

## QA round 1: live-site crawl fixes

- **pageerror "Octal escape sequences are not allowed in template strings"** on `/subnets/27?live=1`. Root cause: `@scure/sr25519` (pulled into the browser live read by `@polkadot/util-crypto`) writes `` `proving${'\0'}0` ``. Next's SWC minifier folds that into `` `proving\00` ``, which is illegal in a template literal, so the whole polkadot chunk failed to parse and the browser read of finney could never start. Fix: `build/octal-safe-loader.cjs`, wired in `next.config.ts` (`webpack` rule on `@scure/sr25519` and `@polkadot/util-crypto`), rewrites that one expression into `"proving" + String.fromCharCode(0) + String.fromCharCode(48)` (the same bytes). Check after a build: no chunk under `.next/static/chunks` should match `` proving\00` ``.
- **request 503 on `/api/subnets/27/live`** and its console line. Root cause: with `ADAPTER_MODE=fake` the route can only answer `not_configured` (503), and the workbench asked it anyway. Fix: `components/collusion-workbench.tsx` asks the server only when `mode === "real"` and otherwise goes straight to the browser read. The route itself is unchanged and still returns 503 to direct callers in fake mode.
- **visible "Try again"**. Root cause: the two causes above made every live read fail, and the red alert card was shown even though a recorded or bundled snapshot stayed usable. Fix: when a labelled snapshot is on screen, a failed read is now one muted line with a "Read finney again" link and a `console.warn`. The alert card is kept only when there is nothing on screen to price.

### QA: external findings

None this round. If the public finney RPC itself refuses a browser read, the workbench says so in the muted line and keeps the recorded read from `public/snapshots/`.

## Phase 5: the conservatory pass: rail awareness, magnetic CTA, scene family, submission package

**Goal:** a judge opening https://ponderis.vercel.app cold sees a finished product in 10 seconds: a one-sentence welcome with the deck above the 390 px fold, a rail that tracks the overview sections, a rail CTA that leans toward the pointer, a scene on every route, and README plus SUBMISSION.md ready to paste.

**Status per slice:**
- A1 (welcome state): done, not built. `app/page.tsx`: small muted kicker "Twelve subnets on the bench, priced by the Yuma engine on this page load" (`words[summaries.length]`, still seed-driven), h1 "SN {cheapest.netuid} can be taken over with {pct} of validator stake." in INK with the share in coral and the tail in italic (two treatments), one 23-word body sentence, the gold `DEMO_PATH` link deleted. Scene 1 sits right of the welcome at lg and after the deck below lg (`order-last lg:order-none`). Latest runs cards dropped `r.note`. "Full history" goes through `Button asChild variant="link"`. Deck link is now a ghost "Open SN n" button.
- A2 (rail section awareness): done, not built. `components/rail-sections.tsx` ("use client", IntersectionObserver, `rootMargin: "-30% 0px -55% 0px"`), rendered under Overview on `/` only, `hidden md:block`. Sections carry `id="welcome"`, `id="bench"`, `id="runs"` with `scroll-mt-6`. The mobile top bar was already solid `bg-background border-b border-border`, sticky, no blur; unchanged.
- A3 (footer, primitives, states): done. Footer is one sentence plus Source and hackathon links (`Button asChild variant="link"`, `_blank` with `rel="noopener noreferrer"`). Card default is `rounded-md`. EmptyState, ErrorState and not-found carry a LeafRule; `app/error.tsx` Back link is a Button link. No bare `<button>`, `<input>` or `<select>` outside `components/ui/` (there were none before either).
- B1 (scene family): done. Slots 4 (workbench, above the engine against chain bars, 1280x420), 5 (EmptyState, 560x560, rendered at 6 to 8 rem), 6 (`/activity` closing scene, 1200x360). New SVGs `public/illustrations/scene-4.svg`, `scene-5.svg`, `scene-6.svg`; token hexes only, no comments, no double hyphen. CLAUDE.md lists `public/illustrations/` under "Never touch": the phase spec asked for these three new files, and no existing file there was changed.
- B2 (magnetic CTA): done, not built. `components/magnetic-cta.tsx` (useGesture onMove/onHover plus useSpring, config tension 320 friction 18). The 24 px padded wrapper (`md:-m-6 md:p-6`, `touch-action: manipulation`) catches the pointer from md up. `app/layout.tsx` is now async and passes `cheapest = { netuid, share }` to `<AppRail cheapest>`; the rail shows "Cheapest on the bench: SN 56 at 26.0%" from md up.
- B3 (motion sweep): done. `ponderis-rise` on the three `/` sections (welcome uses the nth-child group), the workbench result card and the scene 6 image; `/activity` list keeps `ponderis-rise-group`. globals.css adds smooth anchor scrolling only under `prefers-reduced-motion: no-preference`, and `scroll-behavior: auto` in the reduce block.
- C1 (README): done. Two-sentence top, Live line, data line, "Try it in 60 seconds", Addresses table (one row), Architecture mermaid of real modules, Quickstart (5 commands), stack line matched to package.json majors, AI-use disclosure, License section. Track table and the three PROOF blocks are byte-identical.
- C2 (SUBMISSION.md, hygiene): done. `.gitignore` already had `.env*` plus `!.env.example`; `.env.example` already listed all four variables. No change to either; `.farm-live.json` untouched.

**Decisions:**
- Magnet strength mapping: `strength = 1 - share`, where `share` is the lowest non-empty `price.shareOfTotal` on the bench (computed in `app/layout.tsx` with the same rule as `app/page.tsx`), clamped to 0.3..1 inside `MagneticCta`. Max shift is 8 px times strength and max tilt is 3deg times strength. With the current bench (SN 56 at 26.0%) the strength is 0.74, so the button moves up to about 5.9 px and tilts up to about 2.2deg. Without a priced subnet the strength falls back to 0.3.
- The magnet ignores touch pointers, resets on keyboard focus (`onFocusCapture` sets zero), and applies nothing under reduced motion. Server HTML renders `translate3d(0px,0px,0) rotate(0deg)`, which is at rest.
- The h1 keeps the share as `text-primary` because it also has an italic tail (banned prop 7 needs two treatments). The kicker line is a plain muted `<p>`, not a badge.
- The welcome, scene and bench sit in one grid so the scene can come after the deck on mobile without a second `SceneSlot n={1}` call.
- Rail section anchors are `<a href="#id">` links in server HTML; only `aria-current="location"` and the gold border come from the observer.
- DELIVERY.md still has a line about the builder adding a demo link to the form; it is not in the README, SUBMISSION.md or docs/ grep scope, and it was left as written in Phase 4.

**Scene slots:** all six are SVG fallbacks (`public/illustrations/scene-1.svg` to `scene-6.svg`); no `public/brand/scene-*.png` upload exists.

**Failed attempts:** none. No command was run.

**Files changed:** app/page.tsx, app/layout.tsx, app/globals.css, app/error.tsx, app/not-found.tsx, app/activity/page.tsx, app/subnets/page.tsx, components/app-rail.tsx, components/rail-sections.tsx (new), components/magnetic-cta.tsx (new), components/subnet-deck.tsx, components/empty-state.tsx, components/error-state.tsx, components/collusion-workbench.tsx, components/ui/card.tsx, public/illustrations/scene-4.svg (new), public/illustrations/scene-5.svg (new), public/illustrations/scene-6.svg (new), README.md, SUBMISSION.md (new), LICENSE (new), IDENTITY.md (Amendments line only), HANDOFF.md, .farm-commits.json.

**Commands run:** none, the runner runs them. Test commands: `npm test`, `npm run proof`.

**Unverified (needs a command or a browser):**
- `npm run build`: in particular the `useGesture` onMove event narrowing (`"pointerType" in event`) in `components/magnetic-cta.tsx`, and `app/layout.tsx` as an async server layout calling `getAdapter().listSubnets()` (12 sample summaries, the same work `/` already does).
- That the deck starts inside the first 844 px at 390 px wide (estimated top at about 470 px: top bar, kicker, a three-line h1, a three-line sentence, the bench heading).
- That the IntersectionObserver band picks Bench and Latest runs at the right scroll positions on a 1440 px desktop.
- Lighthouse scores, and that `/illustrations/scene-4.svg` to `scene-6.svg` return 200 after deploy.
- `.farm-commits.json`: commit 2 (`rail-sections.tsx`) is only imported by `app-rail.tsx` in commit 5, and the footer change lives in `app/layout.tsx` in commit 5; intermediate commits build, the closing state carries everything.

**Open questions (still pending):**
- Root TAO stake times `TaoWeight`, Yuma 3, liquid alpha: waiting on approval before any `lib/yuma.ts` math change.
- CSP: approve the report-only first step?
- Rate limit on the live route: Vercel firewall rule or an in-route token bucket?

**Manual submit checklist (builder):**
- [ ] Checkpoint #1: project proposal by 6 Dec 2026 15:59 UTC.
- [ ] Checkpoint #2: working prototype by 22 Dec 2026.
- [ ] Final deadline: 12 Jan 2027 15:59 UTC.
- [ ] Select Track "Developer Tools & Infrastructure" in the form.
- [ ] Team member names and the 18+ eligibility confirmation, filled by the builder.
- [ ] Paste the demo video link straight into the form.
- [ ] Share the gallery link for community voting.
- [ ] KYC for payout.

**Next best step:** Phase 6 judge-round fixes.

---

## Phase 4: spring price gauge in a worker, honest wow on SN 27, responsive shell, security pass

**Goal:** On `/subnets/27?live=1&k=0.50&target=255&top=5`, dragging kappa from 0.50 to 0.60 springs the price gauge from 47.9% to 67.1% while the engine runs off the main thread. The rail CTA opens that scenario, the shell meets 44 px touch targets, and the read-only security notes are written.

**Bounty integrations:** none built. Every `targetTracks` row is `kind: "main-placement"` with `entryMode: "automatic"`, so the sponsor-bounty anatomy, the seat rule and the 4 h bounty cap do not apply, and no `requiredTech` product is installed.

**Status:**
- A1 (engine in a Web Worker): done, not built. `lib/yuma.worker.ts` (new), `useEnginePricing` in `components/collusion-workbench.tsx` with `new Worker(new URL("../lib/yuma.worker.ts", import.meta.url), { type: "module" })`, terminated on unmount, request-id ref (newest wins), main-thread fallback (`runOnMain`, the old `priceCollusion` plus `kappaSweep` calls) when `typeof Worker === "undefined"`, construction throws, `onerror` fires or the worker posts an error. `baseIncentive` added to `CollusionResult` (the spec says `PriceResult`; the real interface name is `CollusionResult`). "from zero incentive" replaces the tied rank in the workbench, `components/subnet-deck.tsx`, `app/activity/page.tsx` and the `scripts/proof.ts` demo sentence.
- A2 (spring price gauge, kit interaction 2): done, not built. `components/price-gauge.tsx`, shown in the "Collusion price" card under the `h2` only when the coalition is not empty. DEMO.md now has steps 1 to 8.
- A3 (demo entry): done. `DEMO_NETUID` and `DEMO_PATH` in `lib/config.ts`; rail CTA and the `/` gold link use `DEMO_PATH`; `scripts/proof.ts` appends the mismatch line when the scanned demo netuid differs; README Web Worker bullet removed.
- A4 (responsive, footer): done. Button `h-11` below md, Input `h-11 md:h-9`, Slider 44 px hit area with an 8 px clipped track, rail links `min-h-11`, endpoint line `truncate` plus `title`, footer in `<main>`.
- A5 (meta, landing copy, DELIVERY.md): done.
- B1 (`sec(web)`): done. `scenarioQuerySchema`, four headers, sweeps clean.
- B2 (`docs(security)`): done. `SECURITY.md`, README Security link, findings below.

**Decisions:**
- Worker protocol, slightly wider than the spec's single reply: one priceCollusion on 256 UIDs takes about 450 ms, so the 11-step sweep takes about 5 s. Queuing a full `{ price, sweep }` per drag tick would leave the gauge seconds behind. The worker therefore (1) coalesces price requests so only the newest one waiting is priced, (2) replies `{ kind: "price", id, price, sweep }` at once, with `sweep` taken from a cache or `null`, (3) runs a missing sweep one kappa per task and sends `{ kind: "sweep", id, sweep }` when done, so a newer price request is answered between sweep steps, and (4) caches the sweep by target, goal, bonds penalty and bonds moving average. `kappaSweep` overrides kappa, so its result does not depend on the current kappa, and dragging kappa reprices once instead of 12 times. The math is unchanged: each sweep step is `kappaSweep(input, params, target, topN, [kappa])`.
- The snapshot goes to the worker once per `engineInput` (now its own memo on `snap`), not on every target change.
- The price on screen carries its own scenario (input, kappa, bonds penalty, top N, target). While a newer request is pending, the last price stays and the card says "Repricing in a background thread". The explanation line prints the kappa and bonds penalty that price was computed for, not the slider's current value. `share()` reuses that price only when all five match the sliders.
- The staircase shows only when its cached scenario matches; otherwise "Computing the kappa staircase (11 prices) in a background thread."
- The gauge's percentage is static text (`pct(share)`); only the bar springs, so no overshoot number is ever printed. The gold tick marks kappa on the same 0 to 100% axis, and the caption says kappa applies to active stake, because the bar is a share of all validator stake.
- The engine error surface is `ErrorState` "The engine could not price this scenario. Move a slider to try again." with Try again wired to a main-thread retry.
- The footer link and the `/` demo link go through `Button asChild variant="link"`, which also gives them the 44 px height below md.
- `scenarioQuerySchema`: bounds already existed in `app/subnets/[netuid]/page.tsx` (`num()` at the old lines 22 to 25), but `top` and `target` accepted non-integers (`top=2.5`) and `bp=` (blank) became 0. The schema adds integer checks and blank handling, and each field falls back to undefined.
- The README `demo-netuid` block still says "rank 2 to rank 2" until the runner runs `npm run proof`. It is script output and was not edited by hand.

**Responsive audit (wide and interactive elements per demo route, smallest first):**
- `/activity`: "Clear this browser's runs" (Button sm, now 44 px below md); saved-run links (short text "SN n, UID n", no long ids); seeded run cards (`max-w-[68ch]` text). No fixed widths.
- `/subnets`: filter buttons (Button sm); search Input; table inside `overflow-x-auto` with `w-full`; jump form Input plus Button. No fixed widths above 360 px.
- `/`: deck Previous / Next (Button); scene image `w-full max-w-full`; the grid with the fixed `20rem` column applies only at `lg`; new gold link (Button link).
- `/subnets/[netuid]`: header buttons (Refresh, Share, Export); three sliders; Find button; miner list buttons (sm); endpoint line (`truncate`, `title`); staircase `min-w-[20rem]` (320 px) inside `overflow-x-auto`; bars `min-w-[28rem]` inside `overflow-x-auto`; weight matrix `inline-grid` inside `CardContent className="overflow-x-auto"` in a Card with `overflow-hidden`.
- Shell: rail links `min-h-11`, brand link `min-h-11`, CTA Button sm (44 px below md, `md:h-10`), footer above the bottom bar (`pb-28` on `<main>`).
- `app/error.tsx` and `app/not-found.tsx` render inside the layout; neither renders its own `<html>` (only `app/layout.tsx:36` does).

**Security pass:**
- Contract front skipped: no contracts/ directory; Ponderis only reads finney.
- Wallet greps over the repo excluding `node_modules`, `.next` and `package-lock.json`, for `eth_requestAccounts`, `personal_sign`, `eth_sign`, `wallet_switchEthereumChain`, `approve(`, `wagmi`, `viem`, `ethers`, `web3Enable`, `signRaw`: zero hits in code. The only hit before this block was written was the prose line in the Phase 3 Decisions ("no wagmi, viem, Stellar or Anchor dependency"); this block now names the strings too.
- Blockaid: no wallet code exists, so no wallet warning is expected.
- Sweep of `app components lib` for `http://`, `sk-`, `PRIVATE_KEY`, `[0-9a-f]{64}`, `dangerouslySetInnerHTML`, `console.log`, `target="_blank"`: one `http://`, the SVG namespace `xmlns="http://www.w3.org/2000/svg"` in `app/icon.svg` (not a request; the namespace must be written that way). No secret, key or hash. No `dangerouslySetInnerHTML`. No `console.log`. One `target="_blank"` (`app/layout.tsx` footer) with `rel="noopener noreferrer"`.
- `NEXT_PUBLIC_` values: `NEXT_PUBLIC_SUBTENSOR_RPC` (a public RPC URL) and `NEXT_PUBLIC_BRAND_FILES` (brand file names). Both are public.
- Forms: one `<form>` (`components/subnet-table.tsx:149`, netuid jump). It has no `action` or `method`, and `onSubmit` calls `preventDefault()` then `router.push`. Nothing posts.

**Found but not fixed:**
- Medium: `GET /api/subnets/[netuid]/live` has no per-IP rate limit, so every uncached netuid opens a websocket to finney. `s-maxage=12` softens repeats. Shortest fix: a Vercel firewall rate-limit rule on `/api/subnets/*/live`, or an in-memory token bucket in the route.
- Low: no Content Security Policy. The polkadot wasm, the `wss:` reads and Next's inline scripts need a tested policy. Shortest path: ship `Content-Security-Policy-Report-Only` first, read the reports, then enforce.
- Low: recorded snapshot files are 1 to 2 MB each (`public/snapshots/*.json`). Vercel serves them compressed. Shortest fix: have the proof script write a compact typed form (needs care: rounding would change engine output).

**Cuts:** none. Nothing from Part A or Part B was dropped.

**Failed attempts:** none. No command was run, so build, test and runtime errors are still possible.

**Files changed:** lib/yuma.worker.ts (new), lib/yuma.ts (`baseIncentive` only), components/collusion-workbench.tsx, components/price-gauge.tsx (new), components/subnet-deck.tsx, app/activity/page.tsx, scripts/proof.ts, lib/config.ts, components/app-rail.tsx, components/ui/button.tsx, components/ui/input.tsx, components/ui/slider.tsx, app/layout.tsx, app/page.tsx, lib/schemas.ts, app/subnets/[netuid]/page.tsx, tests/schemas.test.ts, next.config.ts, README.md, DEMO.md, DELIVERY.md (new), SECURITY.md (new), HANDOFF.md, .farm-commits.json (new).

**Commands run:** none, the runner runs them. Test commands: `npm test`, `npm run proof`.

**Unverified (needs a command or a browser):**
- `npm run build`, in particular the worker `new URL(...)` bundling under Next 15 and the zod 4 `preprocess(...).catch(undefined)` output types in `app/subnets/[netuid]/page.tsx`.
- `npm test` with the new `scenarioQuerySchema` cases.
- That the gauge overshoots and settles at 67.1% on SN 27 and the tab stays responsive while dragging.
- In `.farm-commits.json`, commit 1 (worker) touches the workbench, which already imports `components/price-gauge.tsx` from commit 2, so commit 1 does not build on its own; the closing state does.

**Open questions:**
- Root TAO stake times `TaoWeight`, Yuma 3, liquid alpha: still waiting on approval before any `lib/yuma.ts` math change.
- CSP: approve the report-only first step?
- Rate limit on the live route: Vercel firewall rule (no code) or an in-route token bucket?

**Next best step:** Phase 5: kit interaction 3 (pointer tilt or magnetic pull on the rail CTA) and the visual pass.

---

## Phase 3: demo path on real finney data, with recorded fallbacks

**Goal:** DEMO.md steps 2 to 7 run on live finney data, fall back to a real recorded read labelled with its block, then to the bundled sample, and no step waits more than 5 s for something to show.

**Status:**
- Slice 1 (a wow path that can be true): done, not run. `reachesTop(incentive, targetUid, topN)` in `lib/yuma.ts` (`incentive[target] > 0 && rankOf(...) <= topN`), used for the base early return, the greedy loop and the binary search. No other engine math changed. Regression test `"does not accept a coalition when consensus collapses to zero"` in `tests/yuma.test.ts` (stakes 0.45 / 0.30 / 0.25, top 2; hand-worked: kappa 0.60 now gives coalition {0, 1} at 0.75, not {0} at 0.45; kappa 0.50 gives 0.75). `PROOF_NETUIDS` default is `8,19,27,1,4,9,51,64`. Proof table gains `moves with kappa` and `engine ms` (`performance.now()` around the two `summarize` calls). New marker pair `demo-netuid` in `scripts/proof.ts` and README, with a placeholder line until the runner runs `npm run proof`.
- Slice 2 (recorded snapshots, 5 s ceiling): done, not run. `scripts/proof.ts` validates each successful read with `snapshotSchema` and writes `public/snapshots/sn<n>.json`; failed reads write nothing. Workbench: `readRecorded` (5 s budget, null on 404, parse failure or a netuid mismatch), `Via` gains `"recorded"`, the recorded fetch starts in parallel with `readViaServer` inside the one `loadLive`, shows at once, and is replaced by the live result. `SERVER_READ_BUDGET_MS = 8000` in `lib/config.ts` replaces the 60 s sum. Live route sends `public, s-maxage=12, stale-while-revalidate=60` on success and `no-store` on failure; still `netuidParamSchema` first and `toFailure` inside the adapter.
- Slice 3 (browser store, saved runs, write guard): done. `lib/store.ts` is the only file touching `localStorage` (`saveSnapshot`, `cachedSnapshot` now schema-validated, `saveRun`, `listSavedRuns`, `clearPonderisStorage`, `runKey`). `lib/subtensor.ts` re-exports the two snapshot functions. `SavedRun` in `lib/types.ts`. Share link saves the run; the button is `disabled={!snap || saving}`. URL sync: one `history.replaceState` effect writes `k`, `bp`, `top`, `target`, `live` from the deferred values through the same `scenarioUrl` helper Share uses. `/activity` renders `components/saved-runs.tsx` ("Saved in this browser", source badge, "Clear this browser's runs") above the seeded runs.
- Slice 4 (state triad, images): done. `components/error-state.tsx` and `components/empty-state.tsx` are new and wired as in the table below. `SceneSlot` uses `next/image` (`unoptimized` for the SVG path).
- Slice 5 (reset, docs, contract): done, not run. `scripts/demo-reset.ts`, `npm run demo:reset`, `writeBench()` exported from `scripts/seed.ts` (its own console line runs only when invoked as `seed.ts`). README: Storage line, Demo reset section, fallback order, CDN caching line, demo-netuid block. DEMO.md steps 3, 5, 6, 7 and Data honesty updated.

**Decisions:**
- Persistence row: **none on the server.** Seed constants and in-memory data serve every server route. The only mutable state is one browser's saved runs plus its last live snapshot per netuid, in `localStorage` behind `lib/store.ts` (key prefix `ponderis.`). Rejected: KV (no multi-user need, and it would break "no key"); Postgres (nothing is filtered or joined); on-chain (the tool only reads the chain).
- Wallet: not applicable. There is no wallet stack (no wagmi, viem, Stellar or Anchor dependency in `package.json`), so the wallet state machine does not apply.
- Chain reset is a no-op: Ponderis only reads finney. Live numbers change with the block and the UI always names the block. A deterministic demo cycle compares bench samples and recorded snapshots, not live reads.
- Idempotency: `saveRun` dedupes through `runKey` (`sn|block|k|bp|top|target`, kappa and bonds penalty to 2 decimals), replaces the old entry and keeps 20. No API route writes anything, so server idempotency does not apply.
- Slider seeding: the first chain snapshot shown (recorded or live) sets kappa, bonds penalty and target from the chain unless the URL set them. Later snapshots never reset the sliders. Before this phase, a live load always reset kappa and target, so a shared `?live=1&k=0.60` link lost its kappa once the live read arrived; that broke DEMO step 6.
- A `loadId` ref makes a newer `loadLive` call win over a slower older one (Retry while a read is in flight).
- The target is re-checked against the snapshot's miner list, so a URL or recorded target that is not a miner on the live snapshot falls back to the default target.
- The URL keeps `live=1` while a page opened with `live=1` still shows a sample, so a reload asks finney again.
- Recorded files are the full snapshot JSON, not rounded. A 256-UID file with weights and bonds is likely 1 to 2 MB uncompressed (Vercel serves it compressed). Rounding would change engine output, so it was not done.
- Precompute shortcut: the recorded snapshot is the precomputed answer for the 5 s ceiling. If the server read and the browser read are both slow, the recorded read is already on screen, labelled with its block.
- `EmptyState` takes an optional `onAction` for client callers (workbench retry, subnet table "Clear the search"); its link always keeps a real `href`, so server HTML works with JavaScript off.
- `readViaServer` no longer passes `cache: "no-store"`: that mode adds a `no-cache` request header, which could keep the CDN from answering a repeat click. The browser does not keep the reply because the route sends no `max-age`.
- Proof deadline raised from 110 s to 150 s for 8 netuids. The per-read guard still stops reads when less than 40 s remain.

**Route triad map:**

| Route | Skeleton | ErrorState | EmptyState |
| --- | --- | --- | --- |
| `/` | `app/loading.tsx` | `app/error.tsx` | `app/page.tsx` |
| `/subnets` | `app/subnets/loading.tsx` | `app/error.tsx` | `components/subnet-table.tsx` |
| `/subnets/[netuid]` | `app/subnets/[netuid]/loading.tsx` | workbench | workbench |
| `/activity` | `app/activity/loading.tsx` | `app/error.tsx` | `app/activity/page.tsx` and `saved-runs.tsx` |

**Demo steps, real path and fallback:**
- Step 1: `app/page.tsx`, bench samples (expected, no live path).
- Steps 2 to 6: `components/collusion-workbench.tsx`, all inside `loadLive`: `readViaServer`, then `loadLiveSnapshot`, then `readRecorded`, then `cachedSnapshot`, then `initialSnapshot` (bundled sample).
- Step 7: `app/activity/page.tsx` plus `components/saved-runs.tsx`.

**Failed attempts:** none. No command was run, so build, test and runtime errors are still possible.

**Files changed:** lib/yuma.ts, tests/yuma.test.ts, scripts/proof.ts, lib/config.ts, .env.example, lib/store.ts (new), lib/subtensor.ts, lib/types.ts, components/collusion-workbench.tsx, components/saved-runs.tsx (new), components/error-state.tsx (new), components/empty-state.tsx (new), components/subnet-table.tsx, components/scene-slot.tsx, app/api/subnets/[netuid]/live/route.ts, app/activity/page.tsx, app/page.tsx, app/error.tsx, scripts/seed.ts, scripts/demo-reset.ts (new), package.json, README.md, DEMO.md, HANDOFF.md, .farm-commits.json (new).

**Commands run:** none, the runner runs them. Test commands: `npm test`, `npm run proof`, `npm run demo:reset`.

**Unverified (needs a command or a browser):**
- `npm run build` and `npm test` (including the new regression case) have not been run.
- Whether any scanned netuid qualifies for `demo-netuid`. If none does, the human picks the demo netuid before Phase 4.
- Whether Next 15's `history.replaceState` integration triggers any extra render on the workbench route (it should only update the router's URL state).
- The recorded snapshot file size and its load time on a cold Vercel edge.
- Commits 2 and 3 in `.farm-commits.json` import files that land in commit 4 (`error-state`, `empty-state`), so those intermediate commits do not build on their own; the closing state does.

**Open questions:**
- SN 8 accuracy (Spearman 0.521, L1 1.1153 at block #9,624,321): Yuma 3, liquid alpha or root stake. Phase 4/5, not this phase.
- Root TAO stake times `TaoWeight`: asking first before any change to stake weighting.
- Do the bench commit-reveal flags for SN 8, 19 and 27 match live state on finney? (carried from Phase 2)
- Storage key format `NetUidStorageIndex` on newer runtimes (carried from Phase 2).

**Next best step:** Web Worker engine (the sweep reprices 11 times per drag on 256 UIDs), then the spring price gauge (kit interaction 2), then accuracy work on SN 8.

---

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
