# SUBMISSION: Ponderis

Fields in the order of the HackQuest submission form. Each block is ready to paste. Where the form states a character limit, it is noted; where it states none, the text is kept short anyway.

## 1. Project name

Ponderis

## 2. Short description

The form asks for a one-liner; this text is 204 characters.

Ponderis replays Yuma Consensus on a live Bittensor subnet and prices how much validator stake it takes (greedy upper bound) to push one miner into the top ranks. Drag kappa, watch the price move. No key.

Longer description (if the form allows it):

Ponderis turns incentive design review into a number: the share of validator stake a coalition needs to push a chosen miner into the top ranks, computed by a Yuma engine checked against the chain's own incentive vector. On SN 27 at block #9,624,630, that price is 47.9% of stake at kappa 0.50 and 67.1% at kappa 0.60, so a subnet owner can show what a kappa vote buys before it ships.

## 3. Selected track

Developer Tools & Infrastructure

Entry is automatic for all three prize rows (1st Place, 2nd Place, Community Prizes): select the track "Developer Tools & Infrastructure" in the form. No sponsor bounty needs a separate entry.

## 4. Open-source GitHub repo

https://github.com/mericcintosun/ponderis

## 5. Working prototype

https://ponderis.vercel.app

Click "Price a collusion" in the rail. It opens SN 27 on live finney data: 2 validators with 47.9% of stake lift UID 255 from zero incentive to rank 2 at kappa 0.50; at kappa 0.60 it takes 3 validators with 67.1%. Bench subnets on the overview are labelled "Bundled sample"; live reads are labelled "Live read" with their block.

<!-- PROOF:BEGIN demo-accuracy -->
SN 27 at block #9,624,694: Spearman 1.000, L1 0.0000 against chain Incentive.
<!-- PROOF:END demo-accuracy -->

## 6. Technical documentation

README.md in the repo:
- "Try it in 60 seconds": the four-step walk-through.
- "Architecture": a module diagram from the workbench page to the worker, the engine, the adapter, the live route and finney.
- "For mechanism designers" and "For subnet designers: kappa sweep": the greedy upper bound, and the SN 27 price across kappa 0.30 to 0.80 written by `npm run proof`.
- "How it uses Bittensor": RPC endpoints, storage items read, the live API route and its error codes, the fallback order.
- "Quickstart": install, run, test, proof; "Use it from a script" (curl, the `data` fields, a Python check of an exported run) and "What Ponderis reads from finney".
- "Proof": live reads, the demo netuid and the test count, written by `npm run proof`; the accuracy table at the top adds a "why" column.
- SECURITY.md: read-only design, endpoints, browser storage, response headers, open findings.

## 7. Go-to-market summary

Limit: 200 words (this text is about 140 words).

Ponderis is for three groups: subnet owners who propose hyperparameter changes, Track 1 teams designing a new subnet, and validator operators who vote on those changes. Each of them faces the same question before a vote: how much stake would a group need to rig this subnet's rankings today?

Channel: share links. Every scenario in Ponderis is a URL that opens cold with the same subnet, kappa, bonds penalty, target and goal. Owners paste that link into their subnet Discord to defend a proposal with a number instead of an opinion.

Model: the tool stays free and keyless. The paid layer is alerts: watch a subnet and get notified when a hyperparameter vote or a stake shift lowers the takeover price.

Roadmap: root stake weighting (root TAO times tao_weight), Yuma 3 per-bond EMA, and liquid alpha, so live accuracy holds on more subnets.

## 8. Prior-work disclosure

This repository was started during the hackathon. No pre-existing project code is included.

## 9. AI use

The hackathon page states no AI policy. An AI coding agent wrote code in this repository under human direction; the builder set the product and scope and reviewed the result. The product itself calls no AI model.
