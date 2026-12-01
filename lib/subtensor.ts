// Browser side of the live read. The reader itself lives in lib/chain/read-snapshot.ts
// and is shared with the server adapter; this module keeps the browser entry point.
// The cache of the last live read moved to lib/store.ts; it is re-exported here so
// older imports keep resolving.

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

export { cachedSnapshot, saveSnapshot } from "./store";
