// Browser side of the live read. The reader itself lives in lib/chain/read-snapshot.ts
// and is shared with the server adapter; this module keeps the browser entry point and
// the localStorage cache of the last successful live read.

import { RPC_FALLBACK, RPC_PRIMARY } from "./config";
import { readSnapshotWithRetry, type Progress } from "./chain/read-snapshot";
import type { Snapshot } from "./types";

export type { Progress } from "./chain/read-snapshot";

export const RPC_ENDPOINTS = [RPC_PRIMARY, RPC_FALLBACK];

/**
 * Read a live snapshot from the browser: the primary endpoint, then one retry on the
 * archive node. Throws ChainReadError; the caller keeps the labelled snapshot and says so.
 */
export async function loadLiveSnapshot(netuid: number, progress: Progress = () => undefined): Promise<Snapshot> {
  return readSnapshotWithRetry(netuid, progress);
}

const CACHE_KEY = (netuid: number) => `ponderis.snapshot.${netuid}`;

/** Last successful live read, kept so a slow RPC during a demo still shows a real block. */
export function saveSnapshot(s: Snapshot) {
  try {
    localStorage.setItem(CACHE_KEY(s.netuid), JSON.stringify(s));
  } catch {
    /* quota or private mode: caching is optional */
  }
}

export function cachedSnapshot(netuid: number): Snapshot | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY(netuid));
    return raw ? (JSON.parse(raw) as Snapshot) : null;
  } catch {
    return null;
  }
}
