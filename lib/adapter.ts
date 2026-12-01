// The adapter seam. Every page and API route reads data through getAdapter(), never
// from sample literals. ADAPTER_MODE picks the implementation, and adapterMode() below
// is the only place in the codebase that branches on it:
//   fake (default): bundled samples from lib/data/seed.ts, labelled source "sample".
//         readLive reports not_configured, and the workbench reads finney in the browser.
//   real: lib/adapter.real.ts. readLive reads finney on the server; the list, snapshot
//         and run methods still serve the labelled bench samples (see HANDOFF.md).
// The browser live read (lib/subtensor.ts) stays available in every mode.

import { realAdapter } from "./adapter.real";
import { rawAdapterMode } from "./config";
import { findSubnet, runs, sampleSnapshot, subnets } from "./data/seed";
import { HINTS } from "./errors";
import { summarize } from "./summary";
import type { LiveRead, RunEntry, Snapshot, SubnetListItem } from "./types";

export interface PonderisAdapter {
  listSubnets(): Promise<SubnetListItem[]>;
  getSnapshot(netuid: number): Promise<Snapshot | null>;
  listRuns(): Promise<RunEntry[]>;
  /** Read the subnet live from finney on the server, or say why not. Never throws. */
  readLive(netuid: number): Promise<LiveRead>;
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
  async readLive() {
    return { ok: false, error: "not_configured", hint: HINTS.not_configured };
  },
};

export type AdapterMode = "fake" | "real";

export function adapterMode(): AdapterMode {
  return rawAdapterMode() === "real" ? "real" : "fake";
}

export function getAdapter(): PonderisAdapter {
  return adapterMode() === "real" ? realAdapter : fakeAdapter;
}
