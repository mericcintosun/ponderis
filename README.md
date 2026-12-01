# Ponderis

Ponderis replays Yuma Consensus on a Bittensor subnet's weights in your browser, checks the result against the chain's own incentive vector, and tells you how much validator stake it takes to push one chosen miner into the top ranks.

> Live demo: https://ponderis.vercel.app

Track: **Developer Tools & Infrastructure** (2026 Bittensor Global Hackathon).

## The problem

Subnet owners, and teams designing a new subnet, change hyperparameters like `kappa`, `bonds_penalty` and liquid alpha mostly on instinct. Nobody can easily answer the question that matters before the change ships: with the validator set this subnet has today, how much stake would a group need to rig the rankings?

The closest tool, `bactensor/yuma-simulation`, is a Python package that compares Yuma versions on synthetic scenarios. Taostats flags weight copying after it has happened. Neither runs a counterfactual attack on the live metagraph. So the usual way to learn that a rule is weak is to watch emissions leak to the wrong miner.

## The solution

Type a netuid. Ponderis reads the subnet's storage from the public finney RPC (no key, no backend), then:

1. **Replays the epoch.** A TypeScript Yuma engine computes stake-weighted kappa consensus, clipping, ranks, incentive, bond EMA with bonds penalty, and dividends.
2. **Scores itself against the chain.** Engine incentive is compared with the chain's `Incentive` vector: Spearman rank correlation, L1 error, and the list of UIDs that drift. If the engine disagrees with the chain, the page says so.
3. **Prices a collusion.** Pick a miner. Active validators join a coalition in descending stake order until the miner reaches the top N, then a 20-step binary search finds the smallest share of the coalition's weight that has to be diverted. The answer reads like: "3 validators with 31.2% of stake move UID 73 from rank 61 to rank 5."
4. **Lets you move the rules.** Kappa, bonds penalty and the top-N goal are sliders. The price is recomputed as you drag, with a staircase chart of the price across kappa 0.30 to 0.80.
5. **Shares the result.** One link carries netuid, kappa, bonds penalty, target and goal. JSON export gives the full scenario and both incentive vectors, ready to diff against `yuma-simulation` in Python.

One finding the tool surfaces right away: validators whose weights are older than the activity cutoff do not vote, so kappa is measured against *active* stake. On a subnet where idle validators hold 38% of stake, a kappa of 0.50 means a coalition with about 31% of all stake can capture incentive.

## How it uses Bittensor

- `@polkadot/api` connects from the browser to `wss://entrypoint-finney.opentensor.ai:443`, with `wss://archive.chain.opentensor.ai:443` as fallback.
- Storage read from `SubtensorModule`: `SubnetworkN`, `Keys`, `TotalHotkeyAlpha`, `ValidatorPermit`, `LastUpdate`, `ActivityCutoff`, `Weights`, `Bonds`, `Incentive`, `Dividends`, `Kappa`, `BondsPenalty`, `BondsMovingAverage` (mechanism 0).
- The engine (`lib/yuma.ts`) implements Yuma Consensus as described in the Bittensor consensus docs and the kappa and bonds penalty hyperparameter pages.
- The last successful live read is cached in `localStorage`, so a slow RPC still shows a real block, labelled with its block number.

Known limits, stated plainly: stake weight uses alpha stake only (the chain also adds root TAO times `tao_weight`); liquid alpha, Yuma 3 per-bond EMA, mechanisms above 0 and commit-reveal decryption are not implemented yet. On commit-reveal subnets the analysis uses the last revealed weights.

The twelve subnets on the bench are **bundled samples**: seeded metagraphs shaped like real subnets (validator count, stake skew, idle validators, weight copiers) so the app is useful offline. Their "chain" vector is u16-rounded engine output, and the UI labels them as samples everywhere. Any netuid can be read live from the Subnets page or with `/subnets/<netuid>?live=1`.

## Tech stack

Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, shadcn-style primitives, `@polkadot/api`, `@react-spring/web` with `@use-gesture/react` for the throwable subnet deck, `tsx` for the seed script, Vercel.

## Quickstart

```bash
npm install
npm run dev
# open http://localhost:3000
```

`npm run seed` writes `fixtures/bench.json`, every bench summary and run as plain JSON for diffing against Python `yuma-simulation`.

No environment variables are required. To point at your own node, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUBTENSOR_RPC`.

Routes:

- `/` overview: the bench as a throwable deck, cheapest takeover first
- `/subnets` every bench subnet with filter and search, plus "read any netuid from finney"
- `/subnets/[netuid]` the workbench: sliders, collusion price, engine accuracy, weight matrix, share and export
- `/activity` saved runs, each recomputed by the engine on load

## What we would build next

- Move the engine into a Web Worker over `Float64Array` so 256-UID subnets reprice in under 50 ms while dragging.
- Yuma 3 and liquid alpha variants with a switch, plus root stake weighting, to push live Spearman above 0.99 on more subnets.
- Vitest suite against the worked examples in the Bittensor consensus docs.
- Publish `lib/yuma.ts` as a standalone npm package.
- Multi-epoch view: how many epochs a coalition needs before bonds make the attack pay.

## Prior work disclosure

This repository was started during the hackathon. No pre-existing project code is included.

## AI use

We used AI coding assistants for scaffolding and boilerplate. Architecture, product decisions, and final code review are our own.
