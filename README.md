# Ponderis

Who it's for: a subnet owner about to vote on kappa.

Ponderis replays Yuma Consensus on a Bittensor subnet's weights in your browser, checks the result against the chain's own incentive vector, and tells you how much validator stake it takes to push one chosen miner into the top ranks. Subnet owners change hyperparameters like kappa on instinct; Ponderis puts a price on that choice before the vote.

Live: https://ponderis.vercel.app. Click "Price a collusion" in the rail (DEMO steps 5 to 7).

<!-- PROOF:BEGIN accuracy-summary -->
Engine against chain `Incentive` on live finney reads by `npm run proof` (full table in [Proof](#proof)). Low Spearman rows stay in the table.

| netuid | block | Spearman | L1 | drifting UIDs |
| --- | --- | --- | --- | --- |
| 8 | #9,624,629 | 0.521 | 1.1153 | 100 |
| 19 | #9,624,630 | 1.000 | 0.1124 | 6 |
| 27 | #9,624,630 | 1.000 | 0.0000 | 0 |
| 1 | #9,624,630 | 1.000 | 0.0000 | 0 |
| 4 | #9,624,630 | 1.000 | 0.0000 | 0 |
| 9 | #9,624,631 | 1.000 | 0.0000 | 0 |
| 51 | #9,624,631 | 0.929 | 0.0114 | 0 |
| 64 | #9,624,631 | 1.000 | 0.0122 | 0 |

30 of 30 tests passed (`npm test`, Vitest, files in `tests/`).
<!-- PROOF:END accuracy-summary -->

Live demo: steps 2 to 7 read Bittensor finney live (labelled "Live read" with the block); the bench and seeded runs are labelled "Bundled sample".

Track: **Developer Tools & Infrastructure** (2026 Bittensor Global Hackathon). For subnet owners who face a hyperparameter vote, teams designing a new subnet, and validator operators.

## Try it in 60 seconds

- Open `/` and click "Price a collusion" in the left rail. The welcome state above it names the cheapest takeover on the bench as a bundled sample with its block; the deck below walks all twelve samples.
- Open `/subnets`, type a netuid in "Read any subnet from finney". The workbench loads the weight matrix and validator stake with the block number.
- Click "Price a collusion" in the rail. It opens SN 27, target UID 255, goal top 5: 2 validators with 47.9% of stake lift it from zero incentive to rank 2. Drag kappa from 0.50 to 0.60 and the spring gauge settles at 67.1% with 3 validators. Bonds penalty moves the attackers' payoff, not the price.
- Press "Share link". The run is saved in this browser and listed at the top of `/activity`; the link opens cold with the same scenario.

### Known limits

The workbench's "N drifting UIDs" badge counts the miners where engine and chain incentive differ by more than 0.005 of total incentive (`Accuracy.drifting` in `lib/yuma.ts`). Each gap below shows up there first. The live case today is SN 8 (Spearman 0.521 at block #9,624,542).

- **No root stake weighting.** Stake is alpha stake only; the chain also adds root TAO times `tao_weight`, so on subnets where root stake is large the badge counts miners whose validators weigh more on chain than in the engine.
- **No Yuma 3 per-bond EMA.** Bonds use one EMA rate for every bond, so on subnets running Yuma 3 the badge counts miners whose dividends and bond-driven incentive move at a different speed on chain.
- **No liquid alpha.** The bond EMA rate is fixed, so on subnets with liquid alpha switched on the badge counts miners whose bonds the chain moved faster or slower than the engine did.
- **Mechanism 0 only.** Storage is read for mechanism 0, so on subnets with more mechanisms the badge counts miners whose chain incentive includes emission the engine never sees.
- **Commit-reveal uses the last revealed weights.** On commit-reveal subnets the engine replays weights that may be one reveal behind, so the badge counts miners whose newest weights are still hidden.

## Addresses

| What | Where |
| --- | --- |
| Live app | https://ponderis.vercel.app |

There are no contracts: Ponderis only reads the chain.

## The problem

Subnet owners, and teams designing a new subnet, change hyperparameters like `kappa`, `bonds_penalty` and liquid alpha mostly on instinct. Nobody can easily answer the question that matters before the change ships: with the validator set this subnet has today, how much stake would a group need to rig the rankings?

The closest tool, `bactensor/yuma-simulation`, is a Python package that compares Yuma versions on synthetic scenarios. Taostats flags weight copying after it has happened. Neither runs a counterfactual attack on the live metagraph. So the usual way to learn that a rule is weak is to watch emissions leak to the wrong miner.

## The solution

Type a netuid. Ponderis reads the subnet's storage from the public finney RPC (no key; the Ponderis server reads it, or your browser does when the server runs on samples), then:

1. **Replays the epoch.** A TypeScript Yuma engine computes stake-weighted kappa consensus, clipping, ranks, incentive, bond EMA with bonds penalty, and dividends.
2. **Scores itself against the chain.** Engine incentive is compared with the chain's `Incentive` vector: Spearman rank correlation, L1 error, and the list of UIDs that drift. If the engine disagrees with the chain, the page says so.
3. **Prices a collusion.** Pick a miner. Active validators join a coalition in descending stake order until the miner reaches the top N, then a 20-step binary search finds the smallest share of the coalition's weight that has to be diverted. The answer reads like: "3 validators with 31.2% of stake move UID 73 from rank 61 to rank 5."
4. **Lets you move the rules.** Kappa, bonds penalty and the top-N goal are sliders. The price is recomputed in a Web Worker as you drag, with a staircase chart of the price across kappa 0.30 to 0.80.
5. **Shares the result.** One link carries netuid, kappa, bonds penalty, target and goal. JSON export gives the full scenario and both incentive vectors, ready to diff against `yuma-simulation` in Python.

One finding the tool surfaces right away: validators whose weights are older than the activity cutoff do not vote, so kappa is measured against *active* stake. On a subnet where idle validators hold 38% of stake, a kappa of 0.50 means a coalition with about 31% of all stake can capture incentive.

## For mechanism designers

Three steps to check a proposed kappa and bonds penalty on a real subnet:

1. **Open the proposal.** `/subnets/27?live=1&k=0.60&bp=1&top=5&target=255` opens SN 27 on its recorded live read (block #9,624,542, then the current block), with kappa 0.60, bonds penalty 1, target UID 255 and goal top 5. Keep `live=1`: without it SN 27 opens as the bench sample, whose numbers differ.
2. **Read the price on the gauge.** At kappa 0.60 it reads 67.1% (3 validators). The baseline at kappa 0.50 comes from `/subnets/27?live=1&k=0.50&bp=1&top=5&target=255` and reads 47.9% (2 validators). Setting bp=1 leaves the gauge price unchanged: bonds penalty only moves the coalition's dividends.
3. **Read kappa as a share of active stake.** The engine drops every validator whose `LastUpdate` is older than `ActivityCutoff` before it computes consensus. Kappa is compared with the coalition's share of the stake that still votes, so the gauge bar shows a share of all validator stake while its gold tick marks kappa against active stake.

**The price is an upper bound.** `priceCollusion` in `lib/yuma.ts` adds active validators to the coalition in descending stake order until the target reaches the top N, then runs a 20-step binary search on the share of the coalition's weight that has to be diverted. It does not search every subset of validators, so a smaller coalition made of different validators could exist. The price on screen is therefore an upper bound on the cheapest collusion: a real attack costs at most this much stake, and possibly less.

## Architecture

```mermaid
flowchart LR
  page["app/subnets/[netuid]/page.tsx"] --> wb["components/collusion-workbench.tsx"]
  page --> adapter["lib/adapter.ts / lib/adapter.real.ts"]
  wb -->|price and kappa sweep| worker["lib/yuma.worker.ts"]
  worker --> yuma["lib/yuma.ts"]
  wb -->|fetch| live["app/api/subnets/[netuid]/live/route.ts"]
  live --> adapter
  adapter --> reader["lib/chain/read-snapshot.ts"]
  wb -->|browser read| reader
  reader -->|wss| finney[("Bittensor finney")]
  wb -->|recorded read| snaps["public/snapshots/"]
  wb -->|saved runs, last live read| store["lib/store.ts"]
```

## How it uses Bittensor

- `@polkadot/api` connects to `wss://entrypoint-finney.opentensor.ai:443`, with one retry on `wss://archive.chain.opentensor.ai:443`. With `ADAPTER_MODE=real` the Ponderis server does the read; otherwise your browser does it over the same public RPC.
- `GET /api/subnets/<netuid>/live` returns the live snapshot JSON read by the server (`{ ok, data, source: "live", block }`), so any tool can curl it. It retries once on the archive node. Failures come back as `{ ok: false, error, hint }` with a typed code (`invalid_input`, `not_found`, `upstream_timeout`, `upstream_error`, `parse_failure`, `not_configured`).
- Storage read from `SubtensorModule`: `SubnetworkN`, `Keys`, `TotalHotkeyAlpha`, `ValidatorPermit`, `LastUpdate`, `ActivityCutoff`, `Weights`, `Bonds`, `Incentive`, `Dividends`, `Kappa`, `BondsPenalty`, `BondsMovingAverage` (mechanism 0).
- The engine (`lib/yuma.ts`) implements Yuma Consensus as described in the Bittensor consensus docs and the kappa and bonds penalty hyperparameter pages.
- Fallback order in the workbench, each step labelled with its source and block: the server read (8 s budget), then the browser read, then the live read recorded by `npm run proof` in `public/snapshots/sn<netuid>.json`, then the last live read kept in this browser, then the bundled sample. The recorded file is fetched in parallel with the server read, so a real block is on screen within a second while the current block loads.
- `GET /api/subnets/<netuid>/live` sends `Cache-Control: public, s-maxage=12, stale-while-revalidate=60` on success, so a repeat request is served by the CDN. Failures are `no-store`.

Ask the live route directly:

```bash
curl https://ponderis.vercel.app/api/subnets/27/live
```

A deploy that reads finney on the server (`ADAPTER_MODE=real`) answers 200, shortened here:

```json
{ "ok": true, "source": "live", "block": 9624542, "data": { "netuid": 27, "n": 256, ... } }
```

A deploy running on bundled samples answers 503, and the workbench then reads finney from the browser itself:

```json
{ "ok": false, "error": "not_configured", "hint": "The server adapter runs on bundled samples (ADAPTER_MODE=fake). Your browser reads finney directly instead." }
```

The engine is two pure functions in `lib/yuma.ts`:

```ts
interface EpochParams { kappa: number; bondsPenalty: number; bondsMovingAverage: number }
interface EpochInput { stake: number[]; permit: boolean[]; active: boolean[]; weights: number[][]; bondsPrev: number[][] | null }
interface EpochResult { activeStake: number[]; consensus: number[]; incentive: number[]; dividends: number[]; validatorTrust: number[]; bonds: number[][] }
function runEpoch(input: EpochInput, params: EpochParams): EpochResult

interface CollusionResult {
  feasible: boolean; targetUid: number; topN: number; baseRank: number; baseIncentive: number; newRank: number;
  coalition: number[]; shareOfTotal: number; shareOfActive: number; divertedWeight: number;
  coalitionDividendsBefore: number; coalitionDividendsAfter: number; epochsRun: number;
}
function priceCollusion(input: EpochInput, params: EpochParams, targetUid: number, topN: number): CollusionResult
```

The twelve subnets on the bench are **bundled samples**: seeded metagraphs shaped like real subnets (validator count, stake skew, idle validators, weight copiers) so the app is useful offline. Their "chain" vector is u16-rounded engine output, and the UI labels them as samples everywhere. Any netuid can be read live from the Subnets page or with `/subnets/<netuid>?live=1`.

## Tech stack

Next.js 15 (App Router), React 19, TypeScript 5 (strict), Tailwind CSS 4, shadcn-style primitives, `@polkadot/api` 16, zod 4 for edge validation, a Web Worker (`lib/yuma.worker.ts`) that runs collusion pricing and the kappa sweep off the main thread, `@react-spring/web` 10 with `@use-gesture/react` 10 for the throwable subnet deck, the spring price gauge and the magnetic "Price a collusion" button in the rail, Vitest 3 for tests, tsx 4 for the seed and proof scripts, Vercel.

## Track entry

No sponsor bounties exist in this hackathon; one submission enters all three rows automatically.

| Bounty | Prize | Slots | Required tech | Code file | DEMO step |
| --- | --- | --- | --- | --- | --- |
| Developer Tools & Infrastructure 1st Place | 1st Place: $1,500 USD | 1 | Bittensor finney (public RPC) | `lib/yuma.ts`, `lib/chain/read-snapshot.ts` | 3 to 7 |
| Developer Tools & Infrastructure 2nd Place | 2nd Place: $1,000 USD | 1 | Bittensor finney (public RPC) | `lib/yuma.ts`, `lib/chain/read-snapshot.ts` | 3 to 7 |
| Developer Tools & Infrastructure Community Prizes | Community Prizes (5 winners): $100 USD each ($500 USD total) | 5 | Bittensor finney (public RPC) | `lib/yuma.ts`, `lib/chain/read-snapshot.ts` | 3 to 7 |

## Quickstart

```bash
npm install
npm run dev          # open http://localhost:3000
npm test             # Vitest: engine, decoder and schema cases in tests/
npm run proof        # live finney reads written into the Proof section, recorded to public/snapshots/
npm run demo:reset   # regenerate fixtures/bench.json and list the recorded reads
```

`npm run seed` writes `fixtures/bench.json`, every bench summary and run as plain JSON for diffing against Python `yuma-simulation`.

**Storage:** there is no database, so there is nothing to migrate and no schema command exists. Server routes serve seed constants and live reads from memory. The only mutable state is this browser's saved runs and its last live read, kept in browser storage through `lib/store.ts`.

### Demo reset

`npm run demo:reset` regenerates `fixtures/bench.json`, validates every recorded live read in `public/snapshots/` and prints which netuids have one, then prints the one browser step: open `/activity` and press "Clear this browser's runs". The chain needs no reset because Ponderis only reads it. Live numbers move with the block and the UI always names the block, so a repeatable walk-through compares bench samples and recorded reads, not live ones.

No environment variables are required and no key exists. To point at your own node, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUBTENSOR_RPC`. Set `ADAPTER_MODE=real` to have the server read finney live; `PROOF_NETUIDS` picks the netuids `npm run proof` reads.

Routes:

- `/` overview: the cheapest takeover in one sentence, then the bench as a throwable deck
- `/subnets` every bench subnet with filter and search, plus "read any netuid from finney"
- `/subnets/[netuid]` the workbench: sliders, collusion price, engine accuracy, weight matrix, share and export
- `/activity` runs saved in this browser with Share link, then the seeded runs, each recomputed by the engine on load

## What we would build next

- Yuma 3 and liquid alpha variants with a switch, plus root stake weighting, to push live Spearman above 0.99 on more subnets.
- More Vitest cases against the worked examples in the Bittensor consensus docs.
- Publish `lib/yuma.ts` as a standalone npm package.
- Multi-epoch view: how many epochs a coalition needs before bonds make the attack pay.

## Proof

Filled by `npm run proof`. Nothing here is typed by hand.

Live reads:

<!-- PROOF:BEGIN live-read -->
Live reads by `npm run proof` at 2026-12-01 04:34 UTC. Spearman and L1 compare engine incentive with the chain's `Incentive` vector at the chain's own hyperparameters. Prices use the default target (a near-zero miner) and goal top 5. "moves with kappa" is yes when the two prices differ. "engine ms" is the wall time of the two pricing runs. Each successful read is recorded to `public/snapshots/sn<netuid>.json` (recorded this run: SN 8, SN 19, SN 27, SN 1, SN 4, SN 9, SN 51, SN 64).

| netuid | block | UIDs | endpoint | read ms | Spearman | L1 | drifting UIDs | price at kappa 0.50 | price at kappa 0.60 | moves with kappa | engine ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 8 | #9,624,629 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 4474 | 0.521 | 1.1153 | 100 | 83.0% (1 validator, UID 150 to rank 3) | 83.0% (1 validator, UID 150 to rank 3) | no | 1057 |
| 19 | #9,624,630 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1906 | 1.000 | 0.1124 | 6 | 55.3% (1 validator, UID 153 to rank 5) | 55.3% (1 validator, UID 153 to rank 5) | no | 858 |
| 27 | #9,624,630 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 2036 | 1.000 | 0.0000 | 0 | 47.9% (2 validators, UID 255 to rank 2) | 67.1% (3 validators, UID 255 to rank 2) | yes | 889 |
| 1 | #9,624,630 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1832 | 1.000 | 0.0000 | 0 | UID 211 already in top 5 | UID 211 already in top 5 | no | 93 |
| 4 | #9,624,630 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1847 | 1.000 | 0.0000 | 0 | UID 7 already in top 5 | UID 7 already in top 5 | no | 67 |
| 9 | #9,624,631 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1870 | 1.000 | 0.0000 | 0 | UID 171 already in top 5 | UID 171 already in top 5 | no | 103 |
| 51 | #9,624,631 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1853 | 0.929 | 0.0114 | 0 | 22.5% (1 validator, UID 32 to rank 5) | 22.5% (1 validator, UID 32 to rank 5) | no | 902 |
| 64 | #9,624,631 | 256 | wss://entrypoint-finney.opentensor.ai:443 | 1828 | 1.000 | 0.0122 | 0 | 50.4% (1 validator, UID 110 to rank 5) | 50.4% (1 validator, UID 110 to rank 5) | no | 898 |
<!-- PROOF:END live-read -->

Demo netuid (the first scanned netuid where the price exists at kappa 0.50 and 0.60, moves between them, and Spearman is at least 0.95):

<!-- PROOF:BEGIN demo-netuid -->
Demo netuid: **SN 27** (block #9,624,630, Spearman 1.000).

Target UID 255, goal top 5. At kappa 0.50, 2 validators with 47.9% of stake move it from zero incentive to rank 2. At kappa 0.60 it takes 3 validators with 67.1%.

Open `/subnets/27?live=1&k=0.50&target=255&top=5` and drag kappa to 0.60.
<!-- PROOF:END demo-netuid -->

Engine tests:

<!-- PROOF:BEGIN engine-tests -->
30 of 30 tests passed (`npm test`, Vitest, files in `tests/`).
<!-- PROOF:END engine-tests -->

## Security

Read-only, no wallet, no key: see [SECURITY.md](SECURITY.md) for the chain endpoints, browser storage, response headers and open findings.

## Prior work disclosure

This repository was started during the hackathon. No pre-existing project code is included.

## AI use

The hackathon page states no AI policy. An AI coding agent wrote code in this repository under human direction; the builder set the product, the identity and every scope decision, and reviewed the result. The product itself calls no AI model: every number on screen comes from the Yuma engine and finney.

## License

MIT, see [LICENSE](LICENSE).
