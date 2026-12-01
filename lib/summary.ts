// Relative imports so `tsx scripts/seed.ts` can load this module without path aliases.
import { defaultTarget, minerUids } from "./data/seed";
import type { Snapshot, SubnetSummary } from "./types";
import { compareToChain, priceCollusion, runEpoch, type EpochParams } from "./yuma";

export type { SubnetSummary } from "./types";

export const toInput = (s: Snapshot) => ({
  stake: s.stake,
  permit: s.permit,
  active: s.active,
  weights: s.weights,
  bondsPrev: s.bondsPrev,
});

/** Everything a card or row needs, computed by the real engine from the snapshot. */
export function summarize(
  snap: Snapshot,
  opts: { target?: number | null; topN?: number; params?: Partial<EpochParams> } = {}
): SubnetSummary {
  const params = { ...snap.params, ...opts.params };
  const input = toInput(snap);
  const epoch = runEpoch(input, snap.params);
  const miners = minerUids(snap);
  const acc = compareToChain(epoch.incentive, snap.chainIncentive, miners);
  const target = opts.target ?? defaultTarget(snap);
  const topN = opts.topN ?? 5;
  const permitStake = snap.stake.reduce((a, s, i) => a + (snap.permit[i] ? s : 0), 0);
  const idleStake = snap.stake.reduce((a, s, i) => a + (snap.permit[i] && !snap.active[i] ? s : 0), 0);
  return {
    netuid: snap.netuid,
    label: snap.label,
    source: snap.source,
    block: snap.block,
    validators: snap.permit.filter(Boolean).length,
    idleValidators: snap.permit.filter((p, i) => p && !snap.active[i]).length,
    miners: miners.length,
    kappa: params.kappa,
    bondsPenalty: params.bondsPenalty,
    idleStakeShare: permitStake > 0 ? idleStake / permitStake : 0,
    l1: acc.l1,
    spearman: acc.spearman,
    target,
    topN,
    price: priceCollusion(input, params, target, topN),
  };
}

export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
export const blockLabel = (b: number) => `#${b.toLocaleString("en-US")}`;
