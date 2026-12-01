// The adapter seam. Every page and API route reads data through getAdapter(), never
// from sample literals. ADAPTER_MODE picks the implementation:
//   fake (default): bundled samples from lib/data/seed.ts, labelled source "sample".
//   real: Phase 2 adds the server-side finney reader here. Until then "real" also
//         returns fakeAdapter, and since samples keep source "sample", nothing is
//         mislabelled as live.
// The browser live read (lib/subtensor.ts) is separate and stays real in every mode.

import { findSubnet, runs, sampleSnapshot, subnets } from "./data/seed";
import { summarize } from "./summary";
import type { RunEntry, Snapshot, SubnetListItem } from "./types";

export interface PonderisAdapter {
  listSubnets(): Promise<SubnetListItem[]>;
  getSnapshot(netuid: number): Promise<Snapshot | null>;
  listRuns(): Promise<RunEntry[]>;
}

export const fakeAdapter: PonderisAdapter = {
  async listSubnets() {
    return subnets.map((s) => ({ ...summarize(sampleSnapshot(s)), commitReveal: s.commitReveal }));
  },
  async getSnapshot(netuid) {
    const seed = findSubnet(netuid);
    return seed ? sampleSnapshot(seed) : null;
  },
  async listRuns() {
    return runs.flatMap((run) => {
      const seed = findSubnet(run.netuid);
      if (!seed) return [];
      const summary = summarize(sampleSnapshot(seed), {
        target: run.target,
        topN: run.topN,
        params: { kappa: run.kappa, bondsPenalty: run.bondsPenalty },
      });
      return [{ run, summary }];
    });
  },
};

export type AdapterMode = "fake" | "real";

export function adapterMode(): AdapterMode {
  return process.env.ADAPTER_MODE === "real" ? "real" : "fake";
}

export function getAdapter(): PonderisAdapter {
  if (adapterMode() === "real") {
    // Phase 2 adds the server-side finney reader. Until then real mode serves the
    // labelled samples so every route keeps working.
    return fakeAdapter;
  }
  return fakeAdapter;
}
