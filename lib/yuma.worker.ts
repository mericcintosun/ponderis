// Web Worker that runs collusion pricing and the kappa sweep off the main thread.
// Same engine, same math: this file only moves lib/yuma.ts calls to another thread.
//
// Protocol:
//   in:  { type: "load", id, input }     once per snapshot (the toInput result)
//        { type: "price", id, params, target, topN, kappas }
//   out: { kind: "price", id, price, sweep }   sweep is null while the staircase is still running
//        { kind: "sweep", id, sweep }          the staircase, when it was not cached
//        { kind: "error", id, error }
//
// Scheduling, so a drag never queues seconds of stale work:
// - price requests are coalesced: only the newest one waiting is priced;
// - the sweep runs one kappa per task, so a newer price request is answered between steps;
// - the sweep does not depend on the current kappa (kappaSweep overrides it), so it is
//   cached by target, goal and the other parameters. Dragging kappa reprices once.

import { kappaSweep, priceCollusion, type CollusionResult, type EpochInput, type EpochParams } from "./yuma";

export type SweepRow = { kappa: number; result: CollusionResult };

export type PriceMessage = { type: "price"; id: number; params: EpochParams; target: number; topN: number; kappas: number[] };

export type WorkerRequest = { type: "load"; id: number; input: EpochInput } | PriceMessage;

export type WorkerReply =
  | { kind: "loaded"; id: number }
  | { kind: "price"; id: number; price: CollusionResult; sweep: SweepRow[] | null }
  | { kind: "sweep"; id: number; sweep: SweepRow[] }
  | { kind: "error"; id: number; error: string };

interface WorkerScope {
  onmessage: ((e: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: WorkerReply) => void;
}

const scope = self as unknown as WorkerScope;
const MAX_CACHED_SWEEPS = 32;

let input: EpochInput | null = null;
let waiting: PriceMessage | null = null;
let scheduled = false;
const sweepCache = new Map<string, SweepRow[]>();
let job: { key: string; id: number; msg: PriceMessage; done: SweepRow[] } | null = null;

const sweepKey = (m: PriceMessage) =>
  `${m.target}|${m.topN}|${m.params.bondsPenalty}|${m.params.bondsMovingAverage}|${m.kappas.join(",")}`;

const describe = (err: unknown) => (err instanceof Error ? err.message : "engine failure");

function schedule() {
  if (scheduled) return;
  scheduled = true;
  setTimeout(tick, 0);
}

function tick() {
  scheduled = false;
  if (!input) return;

  if (waiting) {
    const msg = waiting;
    waiting = null;
    try {
      const price = priceCollusion(input, msg.params, msg.target, msg.topN);
      const key = sweepKey(msg);
      const cached = sweepCache.get(key) ?? null;
      scope.postMessage({ kind: "price", id: msg.id, price, sweep: cached });
      if (cached) job = null;
      else if (job && job.key === key) job.id = msg.id;
      else job = { key, id: msg.id, msg, done: [] };
    } catch (err) {
      job = null;
      scope.postMessage({ kind: "error", id: msg.id, error: describe(err) });
    }
    if (job || waiting) schedule();
    return;
  }

  if (job) {
    const j = job;
    try {
      const kappa = j.msg.kappas[j.done.length];
      j.done.push(...kappaSweep(input, j.msg.params, j.msg.target, j.msg.topN, [kappa]));
      if (j.done.length >= j.msg.kappas.length) {
        if (sweepCache.size >= MAX_CACHED_SWEEPS) sweepCache.clear();
        sweepCache.set(j.key, j.done);
        job = null;
        scope.postMessage({ kind: "sweep", id: j.id, sweep: j.done });
      } else schedule();
    } catch (err) {
      job = null;
      scope.postMessage({ kind: "error", id: j.id, error: describe(err) });
    }
  }
}

scope.onmessage = (e) => {
  const msg = e.data;
  if (msg.type === "load") {
    input = msg.input;
    sweepCache.clear();
    job = null;
    waiting = null;
    scope.postMessage({ kind: "loaded", id: msg.id });
    return;
  }
  if (!input) {
    scope.postMessage({ kind: "error", id: msg.id, error: "no snapshot loaded" });
    return;
  }
  waiting = msg;
  schedule();
};
