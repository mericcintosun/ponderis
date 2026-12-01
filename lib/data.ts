// Bundled sample snapshots. Each record describes the SHAPE of a subnet (validator
// count, stake skew, idle validators, weight copiers, hyperparameters) and a seeded
// generator expands it into a full metagraph: stake, permits, weight matrix, bonds and
// a u16-rounded incentive vector. They are labelled "bundled sample" everywhere in the
// UI. The live path (lib/subtensor.ts) returns the same Snapshot type from finney.

import { normalize, runEpoch, type EpochParams } from "@/lib/yuma";

export interface SubnetSeed {
  netuid: number;
  /** Workload category used for the sample, not a claim about the live subnet. */
  workload: string;
  validators: number;
  miners: number;
  params: EpochParams;
  /** Validator indices whose last weight update is older than the activity cutoff. */
  idle: number[];
  /** Number of small validators that copy the stake-weighted average. */
  copiers: number;
  /** Power-law exponent of validator stake. Higher means more concentrated. */
  stakeSkew: number;
  /** Disagreement between honest validators, 0 to 1. */
  noise: number;
  commitReveal: boolean;
  block: number;
  capturedAt: string;
  rng: number;
}

export interface Snapshot {
  netuid: number;
  label: string;
  source: "sample" | "live";
  block: number;
  capturedAt: string;
  endpoint: string | null;
  n: number;
  stake: number[];
  permit: boolean[];
  active: boolean[];
  weights: number[][];
  bondsPrev: number[][] | null;
  chainIncentive: number[];
  chainDividends: number[];
  params: EpochParams;
}

const P = (kappa: number, bondsPenalty: number, bondsMovingAverage = 0.9): EpochParams => ({
  kappa,
  bondsPenalty,
  bondsMovingAverage,
});

export const subnets: SubnetSeed[] = [
  { netuid: 3, workload: "Distributed pretraining", validators: 16, miners: 80, params: P(0.5, 1), idle: [1, 4], copiers: 3, stakeSkew: 1.1, noise: 0.25, commitReveal: false, block: 9_412_306, capturedAt: "2026-11-30T18:42:11Z", rng: 301 },
  { netuid: 8, workload: "Price forecasting", validators: 12, miners: 96, params: P(0.5, 0), idle: [0, 3], copiers: 2, stakeSkew: 1.35, noise: 0.3, commitReveal: false, block: 9_412_288, capturedAt: "2026-11-30T18:38:35Z", rng: 802 },
  { netuid: 11, workload: "Text inference", validators: 20, miners: 100, params: P(0.5, 1), idle: [], copiers: 5, stakeSkew: 0.8, noise: 0.2, commitReveal: true, block: 9_411_940, capturedAt: "2026-11-30T17:28:59Z", rng: 1103 },
  { netuid: 13, workload: "Data scraping", validators: 14, miners: 72, params: P(0.5, 0.5), idle: [2, 5, 6], copiers: 2, stakeSkew: 1.0, noise: 0.35, commitReveal: false, block: 9_411_702, capturedAt: "2026-11-30T16:41:23Z", rng: 1307 },
  { netuid: 19, workload: "Image generation", validators: 10, miners: 60, params: P(0.6, 1), idle: [], copiers: 1, stakeSkew: 1.2, noise: 0.18, commitReveal: false, block: 9_411_515, capturedAt: "2026-11-30T16:03:47Z", rng: 1919 },
  { netuid: 21, workload: "Storage proofs", validators: 18, miners: 90, params: P(0.5, 1, 0.95), idle: [7], copiers: 4, stakeSkew: 0.95, noise: 0.22, commitReveal: true, block: 9_410_877, capturedAt: "2026-11-30T13:56:11Z", rng: 2121 },
  { netuid: 27, workload: "Compute marketplace", validators: 8, miners: 48, params: P(0.5, 0), idle: [1], copiers: 0, stakeSkew: 1.6, noise: 0.15, commitReveal: false, block: 9_410_402, capturedAt: "2026-11-30T12:21:05Z", rng: 2727 },
  { netuid: 34, workload: "Deepfake detection", validators: 15, miners: 70, params: P(0.5, 1), idle: [0], copiers: 3, stakeSkew: 1.15, noise: 0.28, commitReveal: false, block: 9_409_996, capturedAt: "2026-11-30T10:59:47Z", rng: 3434 },
  { netuid: 41, workload: "Sports prediction", validators: 11, miners: 64, params: P(0.55, 0.8), idle: [2, 3], copiers: 2, stakeSkew: 1.25, noise: 0.4, commitReveal: false, block: 9_409_511, capturedAt: "2026-11-30T09:22:23Z", rng: 4141 },
  { netuid: 44, workload: "Web search", validators: 13, miners: 80, params: P(0.5, 1), idle: [], copiers: 4, stakeSkew: 1.05, noise: 0.2, commitReveal: false, block: 9_409_080, capturedAt: "2026-11-30T07:56:11Z", rng: 4444 },
  { netuid: 51, workload: "Code generation", validators: 16, miners: 96, params: P(0.5, 0.25), idle: [3, 9], copiers: 3, stakeSkew: 0.9, noise: 0.24, commitReveal: true, block: 9_408_633, capturedAt: "2026-11-30T06:26:47Z", rng: 5151 },
  { netuid: 56, workload: "Protein folding", validators: 9, miners: 56, params: P(0.5, 1), idle: [0, 2], copiers: 1, stakeSkew: 1.4, noise: 0.16, commitReveal: false, block: 9_408_140, capturedAt: "2026-11-30T04:48:23Z", rng: 5656 },
];

export function findSubnet(netuid: number): SubnetSeed | undefined {
  return subnets.find((s) => s.netuid === netuid);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const u16 = (v: number[]) => normalize(v.map((x) => Math.round(x * 65535) / 65535));

const cache = new Map<number, Snapshot>();

/** Expand a seed record into a full metagraph snapshot. Deterministic per netuid. */
export function sampleSnapshot(seed: SubnetSeed): Snapshot {
  const hit = cache.get(seed.netuid);
  if (hit) return hit;
  const rnd = mulberry32(seed.rng);
  const V = seed.validators;
  const n = V + seed.miners;

  const stake = Array.from({ length: n }, (_, i) =>
    i < V ? Math.round(180_000 * (i + 1) ** -seed.stakeSkew * (0.85 + 0.3 * rnd())) : Math.round(40 * rnd())
  );
  const permit = Array.from({ length: n }, (_, i) => i < V);
  const idle = new Set(seed.idle);
  const active = Array.from({ length: n }, (_, i) => i < V && !idle.has(i));

  const quality = Array.from({ length: n }, (_, j) => (j < V ? 0 : rnd() ** 2.2));
  const honestRow = () => normalize(quality.map((q, j) => (j < V ? 0 : Math.max(0, q * (1 + seed.noise * (rnd() * 2 - 1))))));
  const weights: number[][] = Array.from({ length: n }, (_, i) => (i < V ? honestRow() : new Array<number>(n).fill(0)));

  const copierStart = V - seed.copiers;
  if (seed.copiers > 0) {
    const s = normalize(stake.map((x, i) => (i < copierStart ? x : 0)));
    const avg = new Array<number>(n).fill(0);
    for (let i = 0; i < copierStart; i++) for (let j = 0; j < n; j++) avg[j] += s[i] * weights[i][j];
    for (let i = copierStart; i < V; i++) weights[i] = normalize(avg);
  }

  let bonds: number[][] | null = null;
  for (let e = 0; e < 4; e++) bonds = runEpoch({ stake, permit, active, weights, bondsPrev: bonds }, seed.params).bonds;
  const now = runEpoch({ stake, permit, active, weights, bondsPrev: bonds }, seed.params);

  const snap: Snapshot = {
    netuid: seed.netuid,
    label: seed.workload,
    source: "sample",
    block: seed.block,
    capturedAt: seed.capturedAt,
    endpoint: null,
    n,
    stake,
    permit,
    active,
    weights,
    bondsPrev: bonds,
    chainIncentive: u16(now.incentive),
    chainDividends: u16(now.dividends),
    params: seed.params,
  };
  cache.set(seed.netuid, snap);
  return snap;
}

/** Default target: the weakest miner that still earns something. */
export function defaultTarget(snap: Snapshot): number {
  let best = -1;
  for (let j = 0; j < snap.n; j++) {
    if (snap.permit[j]) continue;
    if (snap.chainIncentive[j] <= 0) continue;
    if (best < 0 || snap.chainIncentive[j] < snap.chainIncentive[best]) best = j;
  }
  return best < 0 ? snap.n - 1 : best;
}

export const minerUids = (snap: Snapshot) => snap.permit.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);

/** Saved analyses that make up the activity history. */
export interface RunRecord {
  id: string;
  netuid: number;
  target: number | null;
  topN: number;
  kappa: number;
  bondsPenalty: number;
  at: string;
  by: string;
  note: string;
}

export const runs: RunRecord[] = [
  { id: "run-0412", netuid: 8, target: null, topN: 5, kappa: 0.5, bondsPenalty: 0, at: "2026-11-30T19:05:00Z", by: "owner, SN 8 sample", note: "Baseline before proposing kappa 0.6." },
  { id: "run-0411", netuid: 8, target: null, topN: 5, kappa: 0.6, bondsPenalty: 1, at: "2026-11-30T19:07:40Z", by: "owner, SN 8 sample", note: "Proposed change. Shared with the validator channel." },
  { id: "run-0409", netuid: 13, target: null, topN: 10, kappa: 0.5, bondsPenalty: 0.5, at: "2026-11-30T16:58:12Z", by: "validator ops", note: "Three idle validators make the active set small." },
  { id: "run-0405", netuid: 3, target: null, topN: 5, kappa: 0.5, bondsPenalty: 1, at: "2026-11-30T14:12:30Z", by: "Track 1 team", note: "Checking our own design against a pretraining-shaped subnet." },
  { id: "run-0401", netuid: 27, target: null, topN: 3, kappa: 0.5, bondsPenalty: 0, at: "2026-11-30T12:40:18Z", by: "owner, SN 27 sample", note: "Eight validators, one of them idle. Concentrated stake." },
  { id: "run-0398", netuid: 11, target: null, topN: 5, kappa: 0.5, bondsPenalty: 1, at: "2026-11-30T11:02:44Z", by: "researcher", note: "Flat stake: twenty validators, no idle ones." },
  { id: "run-0394", netuid: 41, target: null, topN: 5, kappa: 0.55, bondsPenalty: 0.8, at: "2026-11-30T09:47:09Z", by: "owner, SN 41 sample", note: "Noisy scoring, two idle validators." },
  { id: "run-0390", netuid: 56, target: null, topN: 3, kappa: 0.5, bondsPenalty: 1, at: "2026-11-30T05:15:51Z", by: "validator ops", note: "Smallest validator set in the bench." },
];
