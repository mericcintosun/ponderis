// Yuma Consensus epoch engine (Yuma 2 style, the "classic" mainline variant).
// Pure TypeScript, no DOM, no network: the same module runs on the server (seed
// summaries), in the browser (live workbench) and later inside a Web Worker.
//
// Implemented steps, in chain order:
//   1. active stake: permitted validators whose last weight update is inside the
//      activity cutoff, normalized to sum 1
//   2. weights: self-weight masked, each row normalized to sum 1
//   3. consensus: per miner column, the stake-weighted kappa quantile
//   4. clipping: W_clipped = min(W, consensus)
//   5. ranks and incentive: R = S . W_clipped, I = R / sum(R)
//   6. bonds: weights for bonds = (1 - bonds_penalty) * W + bonds_penalty * W_clipped,
//      delta = S * W_bonds (column normalized), EMA with alpha = 1 - bonds_moving_average
//   7. dividends: D = B . I, normalized
// Not implemented yet (see HANDOFF.md): liquid alpha, Yuma 3 per-bond EMA, mechid > 0,
// commit-reveal decryption, alpha + root TAO stake weighting.

export interface EpochParams {
  /** Consensus quantile, chain default 0.5 (stored as u16 / 65535). */
  kappa: number;
  /** 0 = bonds follow raw weights, 1 = bonds follow clipped weights. */
  bondsPenalty: number;
  /** EMA memory, chain default 0.9 (stored as u64 / 1e6). */
  bondsMovingAverage: number;
}

export interface EpochInput {
  stake: number[];
  permit: boolean[];
  active: boolean[];
  /** n x n matrix, row = setter uid, column = target uid. Rows need not be normalized. */
  weights: number[][];
  /** Previous bonds, n x n, or null for a cold start. */
  bondsPrev: number[][] | null;
}

export interface EpochResult {
  activeStake: number[];
  consensus: number[];
  incentive: number[];
  dividends: number[];
  validatorTrust: number[];
  bonds: number[][];
}

export function normalize(v: number[]): number[] {
  const s = v.reduce((a, b) => a + b, 0);
  return s > 0 ? v.map((x) => x / s) : v.map(() => 0);
}

function colNormalize(m: number[][]): number[][] {
  const n = m.length;
  const cols = m[0]?.length ?? 0;
  const sums = new Array<number>(cols).fill(0);
  for (let i = 0; i < n; i++) for (let j = 0; j < cols; j++) sums[j] += m[i][j];
  return m.map((row) => row.map((x, j) => (sums[j] > 0 ? x / sums[j] : 0)));
}

/** Stake-weighted quantile of one column: the largest value c with stake(W >= c) >= kappa. */
function weightedMedianCol(values: number[], stake: number[], kappa: number): number {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < values.length; i++) if (stake[i] > 0) pairs.push([values[i], stake[i]]);
  pairs.sort((a, b) => b[0] - a[0]);
  let acc = 0;
  for (const [w, s] of pairs) {
    acc += s;
    if (acc >= kappa - 1e-12) return w;
  }
  return 0;
}

export function runEpoch(input: EpochInput, params: EpochParams): EpochResult {
  const n = input.stake.length;
  const activeStake = normalize(input.stake.map((s, i) => (input.permit[i] && input.active[i] ? s : 0)));

  const W = input.weights.map((row, i) => {
    if (!input.permit[i]) return new Array<number>(n).fill(0);
    return normalize(row.map((x, j) => (i === j ? 0 : Math.max(0, x))));
  });

  const consensus = new Array<number>(n).fill(0);
  const col = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) col[i] = W[i][j];
    consensus[j] = weightedMedianCol(col, activeStake, params.kappa);
  }

  const clipped = W.map((row) => row.map((x, j) => Math.min(x, consensus[j])));
  const validatorTrust = clipped.map((row) => row.reduce((a, b) => a + b, 0));

  const ranks = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const s = activeStake[i];
    if (s === 0) continue;
    for (let j = 0; j < n; j++) ranks[j] += s * clipped[i][j];
  }
  const incentive = normalize(ranks);

  const bp = params.bondsPenalty;
  const delta = colNormalize(
    W.map((row, i) => row.map((x, j) => activeStake[i] * ((1 - bp) * x + bp * clipped[i][j])))
  );
  const alpha = 1 - params.bondsMovingAverage;
  const prev = input.bondsPrev ? colNormalize(input.bondsPrev) : null;
  const bonds = colNormalize(
    delta.map((row, i) => row.map((x, j) => (prev ? alpha * x + (1 - alpha) * prev[i][j] : x)))
  );

  const div = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let acc = 0;
    for (let j = 0; j < n; j++) acc += bonds[i][j] * incentive[j];
    div[i] = acc;
  }

  return { activeStake, consensus, incentive, dividends: normalize(div), validatorTrust, bonds };
}

/** 1-based rank of uid in a vector sorted descending; ties share the better rank. */
export function rankOf(v: number[], uid: number): number {
  const x = v[uid];
  let better = 0;
  for (const y of v) if (y > x + 1e-15) better++;
  return better + 1;
}

function fractionalRanks(v: number[]): number[] {
  const idx = v.map((x, i) => [x, i] as const).sort((a, b) => b[0] - a[0]);
  const r = new Array<number>(v.length);
  let k = 0;
  while (k < idx.length) {
    let e = k;
    while (e + 1 < idx.length && Math.abs(idx[e + 1][0] - idx[k][0]) < 1e-15) e++;
    const avg = (k + e) / 2 + 1;
    for (let t = k; t <= e; t++) r[idx[t][1]] = avg;
    k = e + 1;
  }
  return r;
}

export interface Accuracy {
  l1: number;
  spearman: number;
  /** UIDs where engine and chain differ by more than 0.005 of total incentive. */
  drifting: number[];
}

/** Compare engine output to the chain's own vector over the given uid subset. */
export function compareToChain(engine: number[], chain: number[], uids: number[]): Accuracy {
  const a = normalize(uids.map((u) => engine[u]));
  const b = normalize(uids.map((u) => chain[u]));
  const l1 = a.reduce((acc, x, i) => acc + Math.abs(x - b[i]), 0);
  const ra = fractionalRanks(a);
  const rb = fractionalRanks(b);
  const m = ra.length;
  const mean = (m + 1) / 2;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < m; i++) {
    num += (ra[i] - mean) * (rb[i] - mean);
    da += (ra[i] - mean) ** 2;
    db += (rb[i] - mean) ** 2;
  }
  const spearman = da > 0 && db > 0 ? num / Math.sqrt(da * db) : 1;
  const drifting = uids.filter((_, i) => Math.abs(a[i] - b[i]) > 0.005);
  return { l1, spearman, drifting };
}

export interface CollusionResult {
  feasible: boolean;
  targetUid: number;
  topN: number;
  baseRank: number;
  /** Reporting only: the target's engine incentive before any collusion. 0 means it ties with every non-earner. */
  baseIncentive: number;
  newRank: number;
  coalition: number[];
  /** Coalition stake as a share of ALL validator stake (idle included). */
  shareOfTotal: number;
  /** Coalition stake as a share of ACTIVE stake, the number kappa is compared to. */
  shareOfActive: number;
  /** Minimal fraction of each coalition row diverted to the target. */
  divertedWeight: number;
  coalitionDividendsBefore: number;
  coalitionDividendsAfter: number;
  epochsRun: number;
}

function withCoalition(input: EpochInput, coalition: number[], target: number, f: number): EpochInput {
  const set = new Set(coalition);
  const weights = input.weights.map((row, i) => {
    if (!set.has(i)) return row;
    const r = normalize(row.map((x, j) => (i === j ? 0 : Math.max(0, x))));
    return r.map((x, j) => (1 - f) * x + (j === target ? f : 0));
  });
  return { ...input, weights };
}

const sumAt = (v: number[], idx: number[]) => idx.reduce((a, i) => a + v[i], 0);

/**
 * True when the target earns incentive and sits inside the top N. The incentive check
 * matters: when consensus collapses to zero on every column, all miners tie at rank 1,
 * and a rank test alone would accept that empty epoch as a takeover.
 */
export function reachesTop(incentive: number[], targetUid: number, topN: number): boolean {
  return incentive[targetUid] > 0 && rankOf(incentive, targetUid) <= topN;
}

/**
 * Cheapest collusion search.
 * 1. Greedy coalition: active permitted validators join in descending stake order
 *    until the target reaches rank <= topN with the coalition's full weight on it.
 * 2. Binary search (20 steps) on the diverted weight fraction: the smallest share of
 *    each coalition row that still holds the target inside the top N.
 */
export function priceCollusion(
  input: EpochInput,
  params: EpochParams,
  targetUid: number,
  topN: number
): CollusionResult {
  let epochs = 1;
  const base = runEpoch(input, params);
  const baseRank = rankOf(base.incentive, targetUid);
  const totalPermitStake = sumAt(input.stake, input.stake.map((_, i) => i).filter((i) => input.permit[i]));
  const candidates = input.stake
    .map((s, i) => ({ s, i }))
    .filter(({ s, i }) => input.permit[i] && input.active[i] && s > 0 && i !== targetUid)
    .sort((a, b) => b.s - a.s)
    .map(({ i }) => i);

  const empty: CollusionResult = {
    feasible: false,
    targetUid,
    topN,
    baseRank,
    baseIncentive: base.incentive[targetUid],
    newRank: baseRank,
    coalition: [],
    shareOfTotal: 0,
    shareOfActive: 0,
    divertedWeight: 0,
    coalitionDividendsBefore: 0,
    coalitionDividendsAfter: 0,
    epochsRun: epochs,
  };
  if (reachesTop(base.incentive, targetUid, topN)) return { ...empty, feasible: true };

  for (let k = 1; k <= candidates.length; k++) {
    const coalition = candidates.slice(0, k);
    const full = runEpoch(withCoalition(input, coalition, targetUid, 1), params);
    epochs++;
    if (!reachesTop(full.incentive, targetUid, topN)) continue;

    let lo = 0;
    let hi = 1;
    let best = full;
    for (let step = 0; step < 20; step++) {
      const mid = (lo + hi) / 2;
      const r = runEpoch(withCoalition(input, coalition, targetUid, mid), params);
      epochs++;
      if (reachesTop(r.incentive, targetUid, topN)) {
        hi = mid;
        best = r;
      } else lo = mid;
    }
    return {
      feasible: true,
      targetUid,
      topN,
      baseRank,
      baseIncentive: base.incentive[targetUid],
      newRank: rankOf(best.incentive, targetUid),
      coalition,
      shareOfTotal: totalPermitStake > 0 ? sumAt(input.stake, coalition) / totalPermitStake : 0,
      shareOfActive: sumAt(base.activeStake, coalition),
      divertedWeight: hi,
      coalitionDividendsBefore: sumAt(base.dividends, coalition),
      coalitionDividendsAfter: sumAt(best.dividends, coalition),
      epochsRun: epochs,
    };
  }
  return { ...empty, epochsRun: epochs };
}

/** Collusion price across a kappa range, for the staircase chart. */
export function kappaSweep(
  input: EpochInput,
  params: EpochParams,
  targetUid: number,
  topN: number,
  kappas: number[]
): Array<{ kappa: number; result: CollusionResult }> {
  return kappas.map((kappa) => ({ kappa, result: priceCollusion(input, { ...params, kappa }, targetUid, topN) }));
}
