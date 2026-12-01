# DEMO: Ponderis in 90 seconds

**Problem:** Subnet owners change hyperparameters by instinct.

**Trigger:** typing a netuid.

**Wow moment:** on a real subnet, a small validator coalition pushes a near-zero miner into the top 5, and dragging kappa from 0.50 to 0.60 visibly raises that price. Kappa moves the price. Bonds penalty moves the attackers' payoff, not the price.

**Closing line:** "Defend your hyperparameter proposal with this link. No install, no key."

**Demo start route:** `/`

**Before the walk:** `npm run demo:reset`, then open `/activity` and press "Clear this browser's runs".

## Steps

1. **0 to 10 s, `/` (`app/page.tsx`).** The welcome state shows the cheapest takeover on the bench. Throw the deck.
2. **10 to 25 s, `/subnets` (`app/subnets/page.tsx`).** Type a netuid in "Read any subnet from finney". This navigates to `/subnets/<n>?live=1`.
3. **10 to 25 s, `/subnets/[netuid]` (`app/subnets/[netuid]/page.tsx`).** The weight matrix and validator stake load with a block badge. If a recorded read exists for the netuid it shows within a second, then the current block replaces it.
4. **25 to 45 s, same route.** Engine bars and chain bars overlap, and the Spearman, L1 and drifting-UID badges show.
5. **45 to 75 s, same route.** Use the demo netuid named in the README proof block `demo-netuid` (written by `npm run proof`). Pick its near-zero miner, find the cheapest collusion, drag kappa from 0.50 to 0.60, and the price rises.
6. **75 to 90 s, same route.** Share copies `?k=&bp=&top=&target=&live=1` and saves the run in this browser. The link opens cold in a new tab with the same scenario.
7. **Optional, `/activity` (`app/activity/page.tsx` and `components/saved-runs.tsx`).** Runs saved in this browser on top, labelled with their source and block, then the seeded runs, each recomputed on load.

## Data honesty

Every bench subnet and every seeded activity run is a bundled sample, labelled "Bundled sample" with its block. Steps 2 to 6 read finney live over the public RPC: the Ponderis server reads it through `/api/subnets/<netuid>/live` when `ADAPTER_MODE=real` (the workbench waits 8 s for it), and the browser reads it when the server runs on samples or the server read fails. If both fail, the workbench shows the live read recorded by `npm run proof` (labelled "Recorded live read" with its block), then the last live read kept in this browser, then the bundled sample. It always says in words which one is on screen.
