// The one module that touches localStorage. Ponderis keeps no server-side state: the only
// mutable data is this browser's own saved runs and its last live snapshot per netuid.
// Every function here is safe to call where storage is missing (private mode, quota, SSR):
// reads return empty values and writes are skipped.
//
// Relative imports only, so tsx scripts can load it if they ever need the key format.

import { snapshotSchema } from "./schemas";
import type { SavedRun, Snapshot } from "./types";

const PREFIX = "ponderis.";
const SNAPSHOT_KEY = (netuid: number) => `${PREFIX}snapshot.${netuid}`;
const RUNS_KEY = `${PREFIX}runs`;

/** Most runs kept in this browser; the oldest drop off first. */
export const MAX_SAVED_RUNS = 20;

function storage(): Storage | null {
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Last successful live read, kept so a slow RPC during a demo still shows a real block. */
export function saveSnapshot(s: Snapshot): void {
  try {
    storage()?.setItem(SNAPSHOT_KEY(s.netuid), JSON.stringify(s));
  } catch {
    /* quota or private mode: caching is optional */
  }
}

export function cachedSnapshot(netuid: number): Snapshot | null {
  try {
    const raw = storage()?.getItem(SNAPSHOT_KEY(netuid));
    if (!raw) return null;
    const parsed = snapshotSchema.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.netuid === netuid ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Dedupe key for a saved run: sn|block|k|bp|top|target, with kappa and bonds penalty
 * fixed to 2 decimals. The same scenario on the same block always maps to one key.
 */
export function runKey(r: Pick<SavedRun, "netuid" | "block" | "kappa" | "bondsPenalty" | "topN" | "target">): string {
  return [r.netuid, r.block, r.kappa.toFixed(2), r.bondsPenalty.toFixed(2), r.topN, r.target].join("|");
}

function isSavedRun(x: unknown): x is SavedRun {
  if (!x || typeof x !== "object") return false;
  const r = x as Record<string, unknown>;
  return (
    typeof r.key === "string" &&
    typeof r.netuid === "number" &&
    typeof r.block === "number" &&
    (r.source === "live" || r.source === "recorded" || r.source === "sample") &&
    typeof r.kappa === "number" &&
    typeof r.bondsPenalty === "number" &&
    typeof r.topN === "number" &&
    typeof r.target === "number" &&
    typeof r.shareOfTotal === "number" &&
    typeof r.coalitionSize === "number" &&
    typeof r.newRank === "number" &&
    typeof r.savedAt === "string"
  );
}

/** Saved runs in this browser, newest first. */
export function listSavedRuns(): SavedRun[] {
  try {
    const raw = storage()?.getItem(RUNS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSavedRun) : [];
  } catch {
    return [];
  }
}

/**
 * Save a run. Idempotent: an entry with the same runKey is replaced and moved to the top,
 * so a double click or a retry never duplicates a run. Keeps at most MAX_SAVED_RUNS.
 */
export function saveRun(run: Omit<SavedRun, "key" | "savedAt">): SavedRun {
  const entry: SavedRun = { ...run, key: runKey(run), savedAt: new Date().toISOString() };
  const rest = listSavedRuns().filter((r) => r.key !== entry.key);
  try {
    storage()?.setItem(RUNS_KEY, JSON.stringify([entry, ...rest].slice(0, MAX_SAVED_RUNS)));
  } catch {
    /* quota or private mode: the share link still works without the saved copy */
  }
  return entry;
}

/** Remove every key Ponderis wrote in this browser: saved runs and cached snapshots. */
export function clearPonderisStorage(): void {
  const s = storage();
  if (!s) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    for (const k of keys) s.removeItem(k);
  } catch {
    /* nothing to clear */
  }
}
