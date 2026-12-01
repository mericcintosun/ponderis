// Engine tests on tiny fixed metagraphs. Every expected number is worked out by hand in
// the comment above its expect. UIDs below the miners are validators; miners hold no
// stake and no permit.
import { describe, expect, it } from "vitest";
import { compareToChain, priceCollusion, runEpoch, type EpochInput, type EpochParams } from "../lib/yuma";

const params = (kappa: number): EpochParams => ({ kappa, bondsPenalty: 1, bondsMovingAverage: 0.9 });

describe("runEpoch", () => {
  it("returns a non-negative incentive vector that sums to 1", () => {
    // Validators 0 and 1 (stake 0.6 and 0.4), miners 2 and 3.
    const input: EpochInput = {
      stake: [0.6, 0.4, 0, 0],
      permit: [true, true, false, false],
      active: [true, true, false, false],
      weights: [
        [0, 0, 0.7, 0.3],
        [0, 0, 0.5, 0.5],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      bondsPrev: null,
    };
    const r = runEpoch(input, params(0.5));
    // Consensus col 2: sorted (0.7, s0.6) reaches 0.6 >= 0.5 first, so 0.7.
    // Consensus col 3: sorted (0.5, s0.4) gives 0.4 < 0.5, then (0.3, s0.6) gives 1.0, so 0.3.
    // Clipped: row 0 [0.7, 0.3], row 1 [0.5, 0.3].
    // Ranks: col 2 = 0.6*0.7 + 0.4*0.5 = 0.62; col 3 = 0.6*0.3 + 0.4*0.3 = 0.30; sum 0.92.
    // Incentive: 0.62 / 0.92 = 0.673913, 0.30 / 0.92 = 0.326087, and 0 for validators.
    expect(r.incentive[2]).toBeCloseTo(0.62 / 0.92, 9);
    expect(r.incentive[3]).toBeCloseTo(0.3 / 0.92, 9);
    // 0.673913 + 0.326087 + 0 + 0 = 1
    expect(r.incentive.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
    for (const x of r.incentive) expect(x).toBeGreaterThanOrEqual(0);
  });

  it("clips a lone outlier weight above the kappa quantile down to consensus", () => {
    // Validators 0, 1, 2 with stake 0.4, 0.4, 0.2; miners 3 and 4.
    // Validators 0 and 1 split 0.5 / 0.5. Validator 2 puts everything on miner 3.
    const input: EpochInput = {
      stake: [0.4, 0.4, 0.2, 0, 0],
      permit: [true, true, true, false, false],
      active: [true, true, true, false, false],
      weights: [
        [0, 0, 0, 0.5, 0.5],
        [0, 0, 0, 0.5, 0.5],
        [0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
      bondsPrev: null,
    };
    const r = runEpoch(input, params(0.5));
    // Consensus col 3: sorted (1.0, s0.2) gives 0.2 < 0.5, then (0.5, s0.4) gives 0.6, so 0.5.
    expect(r.consensus[3]).toBeCloseTo(0.5, 12);
    // Validator 2 clipped row: [min(1, 0.5), min(0, 0.5)] = [0.5, 0], so its trust is 0.5.
    expect(r.validatorTrust[2]).toBeCloseTo(0.5, 12);
    // Ranks: col 3 = 0.4*0.5 + 0.4*0.5 + 0.2*0.5 = 0.5; col 4 = 0.4*0.5 + 0.4*0.5 = 0.4; sum 0.9.
    // Incentive for miner 3 = 0.5 / 0.9 = 0.5556 (it would be 0.6 without clipping).
    expect(r.incentive[3]).toBeCloseTo(0.5 / 0.9, 9);
    expect(r.incentive[4]).toBeCloseTo(0.4 / 0.9, 9);
  });

  it("ignores the stake of an inactive validator in consensus", () => {
    // Validator 0 (stake 0.5) is inactive and puts everything on miner 3.
    // Validators 1 and 2 (stake 0.3 and 0.2) put everything on miner 4.
    const input: EpochInput = {
      stake: [0.5, 0.3, 0.2, 0, 0],
      permit: [true, true, true, false, false],
      active: [false, true, true, false, false],
      weights: [
        [0, 0, 0, 1, 0],
        [0, 0, 0, 0, 1],
        [0, 0, 0, 0, 1],
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
      ],
      bondsPrev: null,
    };
    const r = runEpoch(input, params(0.5));
    // Active stake = normalize([0, 0.3, 0.2]) = [0, 0.6, 0.4].
    expect(r.activeStake[0]).toBe(0);
    expect(r.activeStake[1]).toBeCloseTo(0.6, 12);
    // Consensus col 3 only sees validators 1 and 2, both at 0, so 0.
    // (Counting validator 0 would give (1.0, s0.5) reaching 0.5 >= 0.5, so 1.)
    expect(r.consensus[3]).toBe(0);
    // Consensus col 4: (1, s0.6) reaches 0.6 >= 0.5, so 1. Ranks: col 4 = 0.6 + 0.4 = 1.
    expect(r.consensus[4]).toBe(1);
    expect(r.incentive[3]).toBe(0);
    expect(r.incentive[4]).toBeCloseTo(1, 12);
  });
});

describe("compareToChain", () => {
  it("scores identical vectors with Spearman 1 and L1 0", () => {
    const v = [0.1, 0.5, 0.4];
    const acc = compareToChain(v, v, [0, 1, 2]);
    // Ranks [3, 1, 2] on both sides, mean 2, deviations [1, -1, 0]:
    // num = 1 + 1 + 0 = 2, da = db = 2, Spearman = 2 / sqrt(2 * 2) = 1.
    expect(acc.spearman).toBeCloseTo(1, 12);
    // |a - b| = 0 for every uid.
    expect(acc.l1).toBe(0);
    expect(acc.drifting).toEqual([]);
  });
});

describe("priceCollusion", () => {
  it("never gets cheaper when kappa rises from 0.50 to 0.60", () => {
    // Validators 0, 1, 2 with stake 0.38, 0.37, 0.25 (total 1). Miners 3, 4, 5.
    // Everyone splits 0.5 / 0.5 over miners 3 and 4, so miner 5 starts at rank 3. Goal: top 2.
    // The stakes keep the honest remainder above kappa whenever a coalition falls short,
    // so no step hits an all-zero incentive vector (see HANDOFF.md open questions).
    const honest = [0, 0, 0, 0.5, 0.5, 0];
    const zero = [0, 0, 0, 0, 0, 0];
    const input: EpochInput = {
      stake: [0.38, 0.37, 0.25, 0, 0, 0],
      permit: [true, true, true, false, false, false],
      active: [true, true, true, false, false, false],
      weights: [honest, honest, honest, zero, zero, zero],
      bondsPrev: null,
    };
    const atHalf = priceCollusion(input, params(0.5), 5, 2);
    const atSixty = priceCollusion(input, params(0.6), 5, 2);

    // Kappa 0.50, coalition {0}: col 5 sees (1, s0.38), 0.38 < 0.50, so consensus 0.
    // Honest 0.37 + 0.25 = 0.62 >= 0.50 keeps cols 3 and 4 at 0.5, so miner 5 stays rank 3.
    // Coalition {0, 1}: 0.38 + 0.37 = 0.75 >= 0.50, col 5 consensus 1; cols 3 and 4 see only
    // (0.5, s0.25) above zero, 0.25 < 0.50, so consensus 0. Miner 5 is rank 1.
    // Share of total = 0.75 / 1 = 0.75.
    expect(atHalf.coalition).toEqual([0, 1]);
    expect(atHalf.shareOfTotal).toBeCloseTo(0.75, 12);

    // Kappa 0.60, coalition {0}: 0.38 < 0.60 on col 5; honest 0.62 >= 0.60 holds cols 3 and 4.
    // Coalition {0, 1}: 0.75 >= 0.60 on col 5; 0.25 < 0.60 on cols 3 and 4. Share = 0.75.
    expect(atSixty.coalition).toEqual([0, 1]);
    expect(atSixty.shareOfTotal).toBeCloseTo(0.75, 12);

    // 0.75 >= 0.75
    expect(atSixty.shareOfTotal).toBeGreaterThanOrEqual(atHalf.shareOfTotal - 1e-12);
  });

  it("does not accept a coalition when consensus collapses to zero", () => {
    // Validators 0, 1, 2 with stake 0.45, 0.30, 0.25 (total 1). Miners 3, 4, 5.
    // Everyone splits 0.5 / 0.5 over miners 3 and 4; miner 5 starts at rank 3. Goal: top 2.
    const honest = [0, 0, 0, 0.5, 0.5, 0];
    const zero = [0, 0, 0, 0, 0, 0];
    const input: EpochInput = {
      stake: [0.45, 0.3, 0.25, 0, 0, 0],
      permit: [true, true, true, false, false, false],
      active: [true, true, true, false, false, false],
      weights: [honest, honest, honest, zero, zero, zero],
      bondsPrev: null,
    };
    const atHalf = priceCollusion(input, params(0.5), 5, 2);
    const atSixty = priceCollusion(input, params(0.6), 5, 2);

    // Kappa 0.60, coalition {0} at full weight: col 5 sees (1, s0.45), 0.45 < 0.60, so 0.
    // Cols 3 and 4 see (0.5, s0.30) and (0.5, s0.25), 0.55 < 0.60, so 0 as well.
    // Every column has consensus 0 and incentive is all zero: every miner ties at rank 1.
    // The old rank-only test accepted this with shareOfTotal 0.45. It must not.
    const rerun = runEpoch(
      {
        ...input,
        weights: [[0, 0, 0, 0, 0, 1], honest, honest, zero, zero, zero],
      },
      params(0.6)
    );
    expect(rerun.incentive.every((x) => x === 0)).toBe(true);
    expect(atSixty.coalition).not.toEqual([0]);
    expect(atSixty.shareOfTotal).not.toBeCloseTo(0.45, 6);

    // Coalition {0, 1}: 0.75 >= 0.60 on col 5, so consensus f; cols 3 and 4 get (1 - f) * 0.5.
    // Ranks: col 5 = 0.75 f, cols 3 and 4 = 0.5 (1 - f). Top 2 needs 0.75 f >= 0.5 (1 - f), f >= 0.4.
    // Share of total = 0.75 / 1 = 0.75, and the target earns incentive.
    expect(atSixty.coalition).toEqual([0, 1]);
    expect(atSixty.shareOfTotal).toBeCloseTo(0.75, 12);
    expect(atSixty.divertedWeight).toBeGreaterThan(0.39);

    // Kappa 0.50: coalition {0} gives col 5 consensus 0 (0.45 < 0.50) while the honest 0.55
    // keeps cols 3 and 4 at 0.5, so miner 5 stays at rank 3. Coalition {0, 1} wins at 0.75.
    expect(atHalf.coalition).toEqual([0, 1]);
    expect(atHalf.shareOfTotal).toBeCloseTo(0.75, 12);

    // 0.75 >= 0.75: the price never falls as kappa rises.
    expect(atSixty.shareOfTotal).toBeGreaterThanOrEqual(atHalf.shareOfTotal - 1e-12);
  });
});
