// Live metagraph reader for Bittensor finney, keyless, over the public subtensor RPC.
// Isomorphic: the real server adapter (ADAPTER_MODE=real) and the browser fallback
// (lib/subtensor.ts) both call readSnapshotWithRetry. @polkadot/api is imported
// dynamically so it never sits at module top level in any bundle, and next.config.ts
// lists it in serverExternalPackages for the server side.
//
// Storage read (SubtensorModule), all for mechanism 0 where NetUidStorageIndex == netuid:
//   SubnetworkN, Keys, TotalHotkeyAlpha, ValidatorPermit, LastUpdate, ActivityCutoff,
//   Weights, Bonds, Incentive, Dividends, Kappa, BondsPenalty, BondsMovingAverage
// Known simplification: stake weight uses alpha stake only (the chain adds root TAO
// stake times tao_weight). The accuracy panel shows the effect honestly.
//
// Logs carry ids, counts and durations only, never weights, stake or snapshots.

import type { ApiPromise as ApiPromiseType } from "@polkadot/api";
import {
  CONNECT_TIMEOUT_MS,
  LOG_PREFIX,
  METADATA_TIMEOUT_MS,
  READ_TIMEOUT_MS,
  RETRY_COUNT,
  RPC_FALLBACK,
  RPC_PRIMARY,
} from "../config";
import { ChainReadError, type ErrorCode } from "../errors";
import type { Snapshot } from "../types";
import { decodeSparseRow, fromU16, json, num, toVec } from "./decode";

export type Progress = (step: string) => void;

const noop: Progress = () => undefined;

const log = (line: string) => console.info(`${LOG_PREFIX} ${line}`);

/** Keep a ChainReadError as is; wrap anything else under the given code. */
function asChainError(e: unknown, code: ErrorCode): ChainReadError {
  if (e instanceof ChainReadError) return e;
  return new ChainReadError(code, e instanceof Error ? e.message : String(e));
}

/** Race a promise against a timer that rejects with upstream_timeout. The timer is always cleared. */
function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(
      () => reject(new ChainReadError("upstream_timeout", `${what} timed out after ${ms / 1000}s`)),
      ms
    );
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

/** Run an RPC call; any failure that is not already typed becomes upstream_error. */
async function fetchStep<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    throw asChainError(e, "upstream_error");
  }
}

/** Run a decode step; any failure that is not already typed becomes parse_failure. */
function decodeStep<T>(fn: () => T): T {
  try {
    return fn();
  } catch (e) {
    throw asChainError(e, "parse_failure");
  }
}

type Entry = [{ args: unknown[] }, unknown];

async function readStorage(api: ApiPromiseType, endpoint: string, netuid: number, progress: Progress): Promise<Snapshot> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = (api.query as any).subtensorModule;
  if (!q) throw new ChainReadError("upstream_error", "SubtensorModule not found in runtime metadata");

  const header = await fetchStep(api.rpc.chain.getHeader());
  const block = decodeStep(() => header.number.toNumber());
  const n = num(await fetchStep(q.subnetworkN(netuid)));
  if (n === 0) throw new ChainReadError("not_found", `Subnet ${netuid} has no registered UIDs at block ${block}`);
  progress(`Block #${block.toLocaleString("en-US")}: ${n} UIDs, reading hyperparameters`);

  const [kappa, bondsPenalty, bma, incentive, dividends, permit, lastUpdate, cutoff] = await fetchStep(
    Promise.all([
      q.kappa(netuid),
      q.bondsPenalty(netuid),
      q.bondsMovingAverage(netuid),
      q.incentive(netuid),
      q.dividends(netuid),
      q.validatorPermit(netuid),
      q.lastUpdate(netuid),
      q.activityCutoff(netuid),
    ]) as Promise<unknown[]>
  );

  progress("Reading hotkeys and alpha stake");
  const keyEntries: Entry[] = await fetchStep(q.keys.entries(netuid));
  const hotkeys = decodeStep(() => {
    const h = new Array<string>(n).fill("");
    for (const [k, v] of keyEntries) {
      const uid = num(k.args[1]);
      if (uid < n) h[uid] = String(v);
    }
    return h;
  });
  const stakeCodecs: unknown[] = await fetchStep(q.totalHotkeyAlpha.multi(hotkeys.map((h) => [h, netuid])));
  const stake = decodeStep(() => stakeCodecs.map((c) => num(c) / 1e9));

  progress("Reading the weight matrix");
  const wEntries: Entry[] = await fetchStep(q.weights.entries(netuid));
  const weights = decodeStep(() => {
    const w = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const [k, v] of wEntries) {
      const i = num(k.args[1]);
      if (i < n) decodeSparseRow(v, w[i]);
    }
    return w;
  });

  progress("Reading bonds");
  const bEntries: Entry[] = await fetchStep(q.bonds.entries(netuid));
  const bondsPrev = decodeStep(() => {
    if (bEntries.length === 0) return null;
    const b = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (const [k, v] of bEntries) {
      const i = num(k.args[1]);
      if (i < n) decodeSparseRow(v, b[i]);
    }
    return b;
  });

  return decodeStep((): Snapshot => {
    const permits = json<boolean[]>(permit).slice(0, n);
    const last = json<unknown[]>(lastUpdate).map(num);
    const cut = num(cutoff);
    return {
      netuid,
      label: `Subnet ${netuid}`,
      source: "live",
      block,
      capturedAt: new Date().toISOString(),
      endpoint,
      n,
      stake,
      permit: Array.from({ length: n }, (_, i) => Boolean(permits[i])),
      active: Array.from({ length: n }, (_, i) => Boolean(permits[i]) && (last[i] ?? 0) + cut >= block),
      weights,
      bondsPrev,
      chainIncentive: toVec(incentive, n),
      chainDividends: toVec(dividends, n),
      params: {
        kappa: fromU16(kappa),
        bondsPenalty: fromU16(bondsPenalty),
        bondsMovingAverage: num(bma) / 1e6,
      },
    };
  });
}

/** One attempt against one endpoint: connect, load metadata, read storage, disconnect. */
async function readFrom(endpoint: string, netuid: number, progress: Progress): Promise<Snapshot> {
  let mod: typeof import("@polkadot/api");
  try {
    mod = await import("@polkadot/api");
  } catch (e) {
    throw asChainError(e, "upstream_error");
  }
  const { ApiPromise, WsProvider } = mod;

  progress(`Connecting to ${endpoint}`);
  const t0 = Date.now();
  const provider = new WsProvider(endpoint, false);
  let api: ApiPromiseType;
  try {
    await withTimeout(provider.connect(), CONNECT_TIMEOUT_MS, "Connection");
    api = await withTimeout(
      ApiPromise.create({ provider, noInitWarn: true, throwOnConnect: true }),
      METADATA_TIMEOUT_MS,
      "Metadata load"
    );
  } catch (e) {
    await provider.disconnect().catch(() => undefined);
    throw asChainError(e, "upstream_error");
  }
  log(`connected endpoint=${endpoint} ms=${Date.now() - t0}`);

  try {
    return await withTimeout(readStorage(api, endpoint, netuid, progress), READ_TIMEOUT_MS, "Storage read");
  } finally {
    await api.disconnect().catch(() => undefined);
  }
}

/**
 * Read a live snapshot: RPC_PRIMARY first, then exactly RETRY_COUNT retries on
 * RPC_FALLBACK. not_found is final and is not retried. Throws ChainReadError.
 */
export async function readSnapshotWithRetry(netuid: number, progress: Progress = noop): Promise<Snapshot> {
  const endpoints = [RPC_PRIMARY, RPC_FALLBACK];
  const attempts = RETRY_COUNT + 1;
  const t0 = Date.now();
  log(`live read requested netuid=${netuid}`);

  let last = new ChainReadError("upstream_error");
  for (let attempt = 0; attempt < attempts; attempt++) {
    const endpoint = endpoints[Math.min(attempt, endpoints.length - 1)];
    if (attempt > 0) {
      log(`retry endpoint=${endpoint}`);
      progress("Endpoint failed, trying the archive node");
    }
    try {
      const snap = await readFrom(endpoint, netuid, progress);
      log(`snapshot ok block=${snap.block} n=${snap.n} ms=${Date.now() - t0}`);
      return snap;
    } catch (e) {
      last = asChainError(e, "upstream_error");
      if (last.code === "not_found") break;
    }
  }
  log(`live read failed code=${last.code} ms=${Date.now() - t0}`);
  throw last;
}
