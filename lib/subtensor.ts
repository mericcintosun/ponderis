// Live metagraph reader for Bittensor finney, keyless, over the public subtensor RPC.
// Browser only: @polkadot/api is imported dynamically so it never lands in server code.
//
// Storage read (SubtensorModule), all for mechanism 0 where NetUidStorageIndex == netuid:
//   SubnetworkN, Keys, TotalHotkeyAlpha, ValidatorPermit, LastUpdate, ActivityCutoff,
//   Weights, Bonds, Incentive, Dividends, Kappa, BondsPenalty, BondsMovingAverage
// Known simplification: stake weight uses alpha stake only (the chain adds root TAO
// stake times tao_weight). The accuracy panel shows the effect honestly.

import type { Snapshot } from "@/lib/data";

export const RPC_ENDPOINTS = [
  process.env.NEXT_PUBLIC_SUBTENSOR_RPC || "wss://entrypoint-finney.opentensor.ai:443",
  "wss://archive.chain.opentensor.ai:443",
];

export type Progress = (step: string) => void;

const U16 = 65535;
const num = (x: unknown): number => {
  if (x === null || x === undefined) return 0;
  const s = typeof x === "object" && "toString" in (x as object) ? (x as { toString(): string }).toString() : String(x);
  const v = s.startsWith("0x") ? parseInt(s, 16) : Number(s.replace(/,/g, ""));
  return Number.isFinite(v) ? v : 0;
};
const json = <T>(codec: unknown): T => (codec as { toJSON(): T }).toJSON();

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`${what} timed out after ${ms / 1000}s`)), ms)),
  ]);
}

async function readFrom(endpoint: string, netuid: number, progress: Progress): Promise<Snapshot> {
  const { ApiPromise, WsProvider } = await import("@polkadot/api");
  progress(`Connecting to ${endpoint}`);
  const provider = new WsProvider(endpoint, false);
  await withTimeout(provider.connect(), 10_000, "Connection");
  const api = await withTimeout(ApiPromise.create({ provider, noInitWarn: true, throwOnConnect: true }), 20_000, "Metadata load");
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const q = (api.query as any).subtensorModule;
    if (!q) throw new Error("SubtensorModule not found in runtime metadata");

    const header = await api.rpc.chain.getHeader();
    const block = header.number.toNumber();
    const n = num(await q.subnetworkN(netuid));
    if (n === 0) throw new Error(`Subnet ${netuid} has no registered UIDs at block ${block}`);
    progress(`Block #${block.toLocaleString("en-US")}: ${n} UIDs, reading hyperparameters`);

    const [kappa, bondsPenalty, bma, incentive, dividends, permit, lastUpdate, cutoff] = await Promise.all([
      q.kappa(netuid),
      q.bondsPenalty(netuid),
      q.bondsMovingAverage(netuid),
      q.incentive(netuid),
      q.dividends(netuid),
      q.validatorPermit(netuid),
      q.lastUpdate(netuid),
      q.activityCutoff(netuid),
    ]);

    progress("Reading hotkeys and alpha stake");
    const keyEntries: Array<[{ args: unknown[] }, unknown]> = await q.keys.entries(netuid);
    const hotkeys = new Array<string>(n).fill("");
    for (const [k, v] of keyEntries) {
      const uid = num(k.args[1]);
      if (uid < n) hotkeys[uid] = String(v);
    }
    const stakeCodecs: unknown[] = await q.totalHotkeyAlpha.multi(hotkeys.map((h) => [h, netuid]));
    const stake = stakeCodecs.map((c) => num(c) / 1e9);

    progress("Reading the weight matrix");
    const weights = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const wEntries: Array<[{ args: unknown[] }, unknown]> = await q.weights.entries(netuid);
    for (const [k, v] of wEntries) {
      const i = num(k.args[1]);
      if (i >= n) continue;
      for (const [j, w] of json<Array<[number, number]>>(v)) if (j < n) weights[i][j] = w / U16;
    }

    progress("Reading bonds");
    let bondsPrev: number[][] | null = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const bEntries: Array<[{ args: unknown[] }, unknown]> = await q.bonds.entries(netuid);
    for (const [k, v] of bEntries) {
      const i = num(k.args[1]);
      if (i >= n) continue;
      for (const [j, b] of json<Array<[number, number]>>(v)) if (j < n) bondsPrev[i][j] = b / U16;
    }
    if (bEntries.length === 0) bondsPrev = null;

    const permits = json<boolean[]>(permit).slice(0, n);
    const last = json<number[]>(lastUpdate).map(num);
    const cut = num(cutoff);
    const toVec = (c: unknown) => {
      const raw = json<number[]>(c).map(num);
      const s = raw.reduce((a, b) => a + b, 0);
      return Array.from({ length: n }, (_, i) => (s > 0 ? (raw[i] ?? 0) / s : 0));
    };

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
      chainIncentive: toVec(incentive),
      chainDividends: toVec(dividends),
      params: {
        kappa: num(kappa) / U16,
        bondsPenalty: num(bondsPenalty) / U16,
        bondsMovingAverage: num(bma) / 1e6,
      },
    };
  } finally {
    await api.disconnect().catch(() => undefined);
  }
}

/**
 * Read a live snapshot, trying each endpoint in order. Throws with every endpoint's
 * error when all fail; the caller keeps the bundled sample and says so on screen.
 */
export async function loadLiveSnapshot(netuid: number, progress: Progress = () => undefined): Promise<Snapshot> {
  const errors: string[] = [];
  for (const endpoint of RPC_ENDPOINTS) {
    try {
      return await readFrom(endpoint, netuid, progress);
    } catch (e) {
      errors.push(`${endpoint}: ${e instanceof Error ? e.message : String(e)}`);
      progress(`Endpoint failed, trying the next one`);
    }
  }
  throw new Error(errors.join(" | "));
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
