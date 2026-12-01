// Shared types for Ponderis. Pages, API routes, the adapter and the seed script all
// speak these shapes. Engine types are re-exported from lib/yuma.ts so callers have
// one import path.

import type { ErrorCode } from "./errors";
import type { CollusionResult, EpochParams } from "./yuma";

export type { ErrorCode } from "./errors";

export type { Accuracy, CollusionResult, EpochParams } from "./yuma";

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

/** Everything a card or row needs, computed by the engine from one snapshot. */
export interface SubnetSummary {
  netuid: number;
  label: string;
  source: Snapshot["source"];
  block: number;
  validators: number;
  idleValidators: number;
  miners: number;
  kappa: number;
  bondsPenalty: number;
  idleStakeShare: number;
  l1: number;
  spearman: number;
  target: number;
  topN: number;
  price: CollusionResult;
}

export type SubnetListItem = SubnetSummary & { commitReveal: boolean };

export type RunEntry = { run: RunRecord; summary: SubnetSummary };

/** The one response shape every API route returns. */
export type ApiResult<T> =
  | { ok: true; data: T; source: "sample" | "live"; block: number | null }
  | { ok: false; error: ErrorCode; hint: string };

/** What the adapter's live read returns: a server-read snapshot or a typed failure. */
export type LiveRead =
  | { ok: true; snapshot: Snapshot; via: "server" }
  | { ok: false; error: ErrorCode; hint: string };
