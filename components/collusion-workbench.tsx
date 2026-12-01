"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import type { AdapterMode } from "@/lib/adapter";
import { SERVER_READ_BUDGET_MS } from "@/lib/config";
import { defaultTarget, minerUids } from "@/lib/data/seed";
import { ChainReadError, HINTS, type ErrorCode } from "@/lib/errors";
import { liveResponseSchema, snapshotSchema } from "@/lib/schemas";
import { cachedSnapshot, saveRun, saveSnapshot } from "@/lib/store";
import type { SavedRunSource, Snapshot } from "@/lib/types";
import { loadLiveSnapshot } from "@/lib/subtensor";
import { blockLabel, pct, toInput } from "@/lib/summary";
import {
  compareToChain,
  kappaSweep,
  priceCollusion,
  runEpoch,
  type CollusionResult,
  type EpochInput,
  type EpochParams,
} from "@/lib/yuma";
import type { SweepRow, WorkerReply, WorkerRequest } from "@/lib/yuma.worker";
import { PriceGauge } from "@/components/price-gauge";
import { SceneSlot } from "@/components/scene-slot";
import { cn } from "@/lib/utils";

/** How long the workbench waits for the static recorded snapshot file. */
const RECORDED_READ_BUDGET_MS = 5_000;

/**
 * Who produced the snapshot on screen. "recorded" is a live read recorded by npm run proof
 * into public/snapshots/. "cache" is the last live read kept in this browser.
 */
type Via = "server" | "browser" | "recorded" | "cache";

type ServerRead = { ok: true; snapshot: Snapshot } | { ok: false; error: ErrorCode };

/**
 * The live read recorded by `npm run proof` for this netuid, or null when there is none
 * (404), it does not parse, or it does not arrive in time. Never throws.
 */
async function readRecorded(netuid: number): Promise<Snapshot | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), RECORDED_READ_BUDGET_MS);
  try {
    const res = await fetch(`/snapshots/sn${netuid}.json`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const parsed = snapshotSchema.safeParse(await res.json());
    if (!parsed.success || parsed.data.netuid !== netuid || parsed.data.source !== "live") return null;
    return parsed.data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Ask the Ponderis server for a live read. Never throws; every failure comes back as a code. */
async function readViaServer(netuid: number): Promise<ServerRead> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SERVER_READ_BUDGET_MS);
  try {
    // Default cache mode on purpose: "no-store" would add a no-cache request header, and the
    // route's s-maxage is what lets the CDN answer a repeat demo click. The browser itself does
    // not keep the reply (no max-age), and the snapshot names its block either way.
    const res = await fetch(`/api/subnets/${netuid}/live`, { signal: ctrl.signal });
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      return { ok: false, error: "parse_failure" };
    }
    const parsed = liveResponseSchema.safeParse(body);
    if (!parsed.success) return { ok: false, error: "parse_failure" };
    if (!parsed.data.ok) return { ok: false, error: parsed.data.error };
    return { ok: true, snapshot: parsed.data.data };
  } catch {
    return { ok: false, error: ctrl.signal.aborted ? "upstream_timeout" : "upstream_error" };
  } finally {
    clearTimeout(timer);
  }
}

/** Codes after which the browser read is worth trying. not_found would fail the same way. */
function browserCanHelp(code: ErrorCode): boolean {
  switch (code) {
    case "not_configured":
    case "upstream_timeout":
    case "upstream_error":
    case "parse_failure":
      return true;
    case "not_found":
    case "invalid_input":
      return false;
  }
}

/** On-screen wording for a failed live read, chosen by code. */
function failureText(code: ErrorCode): string {
  switch (code) {
    case "not_found":
      return `${HINTS.not_found} Check the netuid on taostats.io/subnets.`;
    case "upstream_timeout":
      return "The public finney RPC did not answer in time.";
    case "upstream_error":
      return "The public finney RPC refused the connection or the read.";
    case "parse_failure":
      return HINTS.parse_failure;
    case "not_configured":
      return HINTS.not_configured;
    case "invalid_input":
      return HINTS.invalid_input;
  }
}

export interface WorkbenchInitial {
  kappa?: number;
  bondsPenalty?: number;
  topN?: number;
  target?: number;
  live?: boolean;
}

const KAPPAS = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8];

/** The scenario as a workbench URL. Share and the address bar sync use the same names. */
function scenarioUrl(
  origin: string,
  netuid: number,
  s: { kappa: number; bp: number; topN: number; target: number | null; live: boolean }
): URL {
  const u = new URL(`/subnets/${netuid}`, origin);
  u.searchParams.set("k", s.kappa.toFixed(2));
  u.searchParams.set("bp", s.bp.toFixed(2));
  u.searchParams.set("top", String(s.topN));
  if (s.target !== null) u.searchParams.set("target", String(s.target));
  if (s.live) u.searchParams.set("live", "1");
  return u;
}

type Status = { kind: "idle" } | { kind: "loading"; step: string; n: number } | { kind: "error"; message: string };

/** One scenario to price: the snapshot's engine input, the slider values, the target and the goal. */
type PriceRequest = { input: EpochInput; params: EpochParams; target: number; topN: number };

/** What a price or sweep on screen was computed for, so it is never shown for another scenario. */
type Scenario = { input: EpochInput; kappa: number; bondsPenalty: number; topN: number; target: number };

const scenarioOf = (r: PriceRequest): Scenario => ({
  input: r.input,
  kappa: r.params.kappa,
  bondsPenalty: r.params.bondsPenalty,
  topN: r.topN,
  target: r.target,
});

/** The staircase ignores the current kappa (it sweeps its own), so it matches on everything else. */
const sweepMatches = (s: Scenario, r: PriceRequest) =>
  s.input === r.input && s.target === r.target && s.topN === r.topN && s.bondsPenalty === r.params.bondsPenalty;

/**
 * Prices the scenario in a Web Worker (lib/yuma.worker.ts) so dragging a slider never blocks
 * the page. The newest request wins: a reply for an older request id is dropped, the same
 * pattern as loadId. Without Worker support, or after the worker reports an error, the same
 * priceCollusion and kappaSweep calls run on the main thread, as they did before the worker.
 */
function useEnginePricing(request: PriceRequest | null) {
  const [priced, setPriced] = useState<(Scenario & { id: number; price: CollusionResult }) | null>(null);
  const [swept, setSwept] = useState<(Scenario & { sweep: SweepRow[] }) | null>(null);
  const [wantId, setWantId] = useState(0);
  const [failed, setFailed] = useState(false);
  const worker = useRef<Worker | null>(null);
  const sentInput = useRef<EpochInput | null>(null);
  const mainOnly = useRef(false);
  const reqId = useRef(0);
  const latest = useRef<PriceRequest | null>(null);

  // Main-thread fallback: the pre-worker behavior, unchanged.
  const runOnMain = useCallback((id: number, r: PriceRequest) => {
    try {
      const price = priceCollusion(r.input, r.params, r.target, r.topN);
      const sweep = kappaSweep(r.input, r.params, r.target, r.topN, KAPPAS);
      if (id !== reqId.current) return;
      setPriced({ ...scenarioOf(r), id, price });
      setSwept({ ...scenarioOf(r), sweep });
      setFailed(false);
    } catch {
      if (id === reqId.current) setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (typeof Worker === "undefined") {
      mainOnly.current = true;
      return;
    }
    let w: Worker;
    try {
      w = new Worker(new URL("../lib/yuma.worker.ts", import.meta.url), { type: "module" });
    } catch {
      mainOnly.current = true;
      return;
    }
    const giveUp = () => {
      if (worker.current !== w) return;
      mainOnly.current = true;
      worker.current = null;
      w.terminate();
      const r = latest.current;
      if (r) runOnMain(reqId.current, r);
    };
    w.onmessage = (e: MessageEvent<WorkerReply>) => {
      const reply = e.data;
      if (reply.kind === "error") {
        giveUp();
        return;
      }
      if (reply.kind === "loaded") return;
      const r = latest.current;
      if (!r || reply.id !== reqId.current) return;
      if (reply.kind === "price") {
        setPriced({ ...scenarioOf(r), id: reply.id, price: reply.price });
        setFailed(false);
        if (reply.sweep) setSwept({ ...scenarioOf(r), sweep: reply.sweep });
      } else {
        setSwept({ ...scenarioOf(r), sweep: reply.sweep });
      }
    };
    w.onerror = (ev) => {
      ev.preventDefault();
      giveUp();
    };
    worker.current = w;
    sentInput.current = null;
    return () => {
      w.terminate();
      if (worker.current === w) worker.current = null;
      sentInput.current = null;
    };
  }, [runOnMain]);

  useEffect(() => {
    latest.current = request;
    if (!request) return;
    const id = ++reqId.current;
    setWantId(id);
    const w = worker.current;
    if (!w || mainOnly.current) {
      runOnMain(id, request);
      return;
    }
    const send = (m: WorkerRequest) => w.postMessage(m);
    // The snapshot goes over once; every later request only carries the slider values.
    if (sentInput.current !== request.input) {
      send({ type: "load", id, input: request.input });
      sentInput.current = request.input;
    }
    send({ type: "price", id, params: request.params, target: request.target, topN: request.topN, kappas: KAPPAS });
  }, [request, runOnMain]);

  // After a failure, price the newest scenario again on the main thread.
  const retry = useCallback(() => {
    const r = latest.current;
    if (!r) return;
    const id = ++reqId.current;
    setWantId(id);
    setFailed(false);
    runOnMain(id, r);
  }, [runOnMain]);

  const sweep = swept && request && sweepMatches(swept, request) ? swept.sweep : null;
  return {
    priced,
    sweep,
    failed,
    retry,
    pricePending: request !== null && !failed && priced?.id !== wantId,
    sweepPending: request !== null && !failed && sweep === null,
  };
}

export function CollusionWorkbench({
  netuid,
  initial,
  initialSnapshot,
  mode,
}: {
  netuid: number;
  initial: WorkbenchInitial;
  initialSnapshot: Snapshot | null;
  mode: AdapterMode;
}) {
  const [snap, setSnap] = useState<Snapshot | null>(initialSnapshot);
  const [via, setVia] = useState<Via | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [kappa, setKappa] = useState(initial.kappa ?? snap?.params.kappa ?? 0.5);
  const [bp, setBp] = useState(initial.bondsPenalty ?? snap?.params.bondsPenalty ?? 1);
  const [topN, setTopN] = useState(initial.topN ?? 5);
  const [target, setTarget] = useState<number | null>(initial.target ?? null);
  const [armed, setArmed] = useState(initial.kappa !== undefined || initial.target !== undefined);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  // The first chain snapshot shown seeds kappa, bonds penalty and target from the chain,
  // unless the URL already set them. Later snapshots (recorded replaced by live, a refresh)
  // never reset the sliders, so a drag made while a read is in flight survives it.
  const seeded = useRef(false);
  // Each loadLive call gets an id; a slower earlier call can never overwrite a newer one.
  const loadId = useRef(0);

  const loadLive = useCallback(async () => {
    const id = ++loadId.current;
    const current = () => loadId.current === id;
    let steps = 0;
    let settled = false;

    const show = (s: Snapshot, from: Via) => {
      setSnap(s);
      setVia(from);
      if (!seeded.current) {
        seeded.current = true;
        if (initial.kappa === undefined) setKappa(s.params.kappa);
        if (initial.bondsPenalty === undefined) setBp(s.params.bondsPenalty);
        if (initial.target === undefined) setTarget(null);
      }
    };
    const applyLive = (live: Snapshot, from: Via) => {
      settled = true;
      if (!current()) return;
      saveSnapshot(live);
      show(live, from);
      setStatus({ kind: "idle" });
    };

    // 0. The recorded live read (npm run proof) starts in parallel. A static file answers in
    //    well under a second, so the screen shows a real block at once while finney is asked.
    const recordedRead = readRecorded(netuid);
    void recordedRead.then((rec) => {
      if (rec && !settled && current()) show(rec, "recorded");
    });

    // 1. The Ponderis server reads finney (ADAPTER_MODE=real), within SERVER_READ_BUDGET_MS.
    //    With ADAPTER_MODE=fake the route can only answer not_configured (503), so the
    //    workbench does not ask it and goes straight to the browser read.
    let code: ErrorCode = "not_configured";
    if (mode === "real") {
      setStatus({ kind: "loading", step: "Asking the Ponderis server to read finney", n: 0 });
      const server = await readViaServer(netuid);
      if (!current()) return;
      if (server.ok) {
        applyLive(server.snapshot, "server");
        return;
      }
      code = server.error;
    }

    // 2. Your browser reads finney over the same public RPC.
    if (browserCanHelp(code)) {
      setStatus({ kind: "loading", step: "Reading finney from your browser", n: ++steps });
      try {
        const live = await loadLiveSnapshot(netuid, (step) => {
          if (current()) setStatus({ kind: "loading", step, n: ++steps });
        });
        applyLive(live, "browser");
        return;
      } catch (e) {
        code = e instanceof ChainReadError ? e.code : "upstream_error";
        console.warn(`[ponderis] browser live read for SN ${netuid} did not complete: ${code}`);
      }
    }
    settled = true;
    if (!current()) return;

    // 3. The recorded live read, 4. the last live read kept in this browser,
    // 5. else the bundled sample stays on screen.
    const recorded = await recordedRead;
    if (!current()) return;
    const cached = recorded ? null : cachedSnapshot(netuid);
    let kept = "";
    if (recorded) {
      show(recorded, "recorded");
      kept = ` Showing the live read recorded by npm run proof, block ${blockLabel(recorded.block)}.`;
    } else if (cached) {
      show(cached, "cache");
      kept = ` Showing the last live read, block ${blockLabel(cached.block)}.`;
    }
    // A labelled snapshot (recorded, cached or the bundled sample) keeps the workbench usable,
    // so the miss is a quiet note; the alert card is only for a screen with nothing to price.
    setStatus({ kind: "error", message: `${failureText(code)}${kept}` });
    // initial.* is read once per mount, on purpose: the URL values only seed the first view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [netuid, mode]);

  useEffect(() => {
    if (initial.live || !initialSnapshot) void loadLive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dKappa = useDeferredValue(kappa);
  const dBp = useDeferredValue(bp);
  const dTop = useDeferredValue(topN);

  // The engine input depends on the snapshot only, so picking another target does not
  // rebuild it (and the worker does not get the snapshot again).
  const engineInput = useMemo(() => (snap ? toInput(snap) : null), [snap]);

  const model = useMemo(() => {
    if (!snap || !engineInput) return null;
    const input = engineInput;
    const miners = minerUids(snap);
    const chainEpoch = runEpoch(input, snap.params);
    const accuracy = compareToChain(chainEpoch.incentive, snap.chainIncentive, miners);
    // A target from the URL or an earlier snapshot only counts if it is a miner here.
    const tgt = target !== null && miners.includes(target) ? target : defaultTarget(snap);
    return { input, miners, chainEpoch, accuracy, tgt };
  }, [snap, engineInput, target]);

  const params = useMemo(
    () => (snap ? { ...snap.params, kappa: dKappa, bondsPenalty: dBp } : null),
    [snap, dKappa, dBp]
  );

  const request = useMemo<PriceRequest | null>(
    () => (model && params && armed ? { input: model.input, params, target: model.tgt, topN: dTop } : null),
    [model, params, armed, dTop]
  );
  const engine = useEnginePricing(request);
  // The last price stays on screen while a newer one is computed; it names its own kappa,
  // bonds penalty and target, so the text never mixes two scenarios.
  const priced = armed ? engine.priced : null;
  const price = priced?.price ?? null;
  const sweep = engine.sweep;

  const isLive = snap?.source === "live";
  // A page opened with live=1 keeps asking for a live read on reload, even while a sample shows.
  const liveInUrl = isLive || initial.live === true;
  const tgtForUrl = model?.tgt ?? null;

  // The address bar always holds the scenario on screen (same names as the share link),
  // so a reload or a copied address reopens the same view. One replaceState, no router call.
  useEffect(() => {
    if (!snap) return;
    const u = scenarioUrl(window.location.origin, netuid, { kappa: dKappa, bp: dBp, topN: dTop, target: tgtForUrl, live: liveInUrl });
    const next = `${u.pathname}${u.search}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [netuid, snap, dKappa, dBp, dTop, tgtForUrl, liveInUrl]);

  const shareUrl = () =>
    scenarioUrl(window.location.origin, netuid, { kappa, bp, topN, target: tgtForUrl, live: isLive }).toString();

  const savedSource = (): SavedRunSource => (via === "recorded" ? "recorded" : isLive ? "live" : "sample");

  const share = async () => {
    if (!snap || !model || saving) return;
    setSaving(true);
    try {
      // Reuse the price on screen when it matches the sliders; otherwise price this exact scenario.
      const p =
        priced &&
        priced.input === model.input &&
        priced.kappa === kappa &&
        priced.bondsPenalty === bp &&
        priced.topN === topN &&
        priced.target === model.tgt
          ? priced.price
          : priceCollusion(model.input, { ...snap.params, kappa, bondsPenalty: bp }, model.tgt, topN);
      saveRun({
        netuid,
        block: snap.block,
        source: savedSource(),
        kappa,
        bondsPenalty: bp,
        topN,
        target: model.tgt,
        shareOfTotal: p.coalition.length > 0 ? p.shareOfTotal : 0,
        coalitionSize: p.coalition.length,
        newRank: p.newRank,
      });
      const url = shareUrl();
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      } catch {
        window.prompt("Copy this link", url);
      }
    } finally {
      setSaving(false);
    }
  };

  const exportJson = () => {
    if (!snap || !model) return;
    const body = {
      tool: "ponderis",
      netuid,
      source: snap.source,
      block: snap.block,
      endpoint: snap.endpoint,
      chainParams: snap.params,
      scenario: { kappa, bondsPenalty: bp, topN, target: model.tgt },
      accuracy: model.accuracy,
      collusion: price,
      kappaSweep: sweep?.map((s) => ({ kappa: s.kappa, shareOfTotal: s.result.shareOfTotal, validators: s.result.coalition.length })),
      engineIncentive: model.chainEpoch.incentive,
      chainIncentive: snap.chainIncentive,
    };
    const blob = new Blob([JSON.stringify(body, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ponderis-sn${netuid}-block${snap.block}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const header = (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <h1 className="text-4xl md:text-5xl">
          SN {netuid} <span className="text-muted-foreground">{snap?.label ?? "live workbench"}</span>
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {snap ? (
            <Badge variant={snap.source === "live" ? "ok" : "outline"}>
              {snap.source !== "live" ? "Bundled sample" : via === "recorded" ? "Recorded live read" : "Live read"}
            </Badge>
          ) : null}
          {snap ? <span>Block {blockLabel(snap.block)}</span> : null}
          {snap?.endpoint ? (
            <span className="min-w-0 max-w-full truncate" title={snap.endpoint}>
              via {snap.endpoint}
            </span>
          ) : null}
        </div>
        <div className="space-y-0.5 text-sm text-muted-foreground">
          {snap ? (
            <p>
              {snap.source === "sample"
                ? `Bundled sample, block ${blockLabel(snap.block)}: not live chain data.`
                : via === "server"
                  ? `Read by the Ponderis server from finney, block ${blockLabel(snap.block)}.`
                  : via === "browser"
                    ? `Read by your browser from finney, block ${blockLabel(snap.block)}.`
                    : via === "recorded"
                      ? `Recorded live read from finney by npm run proof, block ${blockLabel(snap.block)}.${status.kind === "loading" ? " Loading the current block." : ""}`
                      : `Last live read kept in this browser, block ${blockLabel(snap.block)}: finney did not answer this time.`}
            </p>
          ) : null}
          <p>
            {mode === "real"
              ? "Server adapter: live finney reader"
              : "Server adapter: bundled samples (ADAPTER_MODE=fake)"}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void loadLive()} disabled={status.kind === "loading"}>
          {status.kind === "loading" ? "Reading finney" : snap?.source === "live" ? "Refresh from finney" : "Load live from finney"}
        </Button>
        <Button variant="outline" onClick={() => void share()} disabled={!snap || saving}>
          {saving ? "Saving run" : copied ? "Link copied, run saved" : "Share link"}
        </Button>
        <Button variant="outline" onClick={exportJson} disabled={!snap}>
          Export JSON
        </Button>
      </div>
    </div>
  );

  const statusLine =
    status.kind === "loading" ? (
      <Card className="p-4 text-sm" role="status">
        <div className="flex items-center justify-between gap-3">
          <span>{status.step}</span>
          <span className="tabular-nums text-muted-foreground">step {Math.min(status.n + 1, 6)} of 6</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-md bg-secondary">
          <div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${(Math.min(status.n + 1, 6) / 6) * 100}%` }} />
        </div>
      </Card>
    ) : status.kind === "error" && snap ? (
      <p className="max-w-[68ch] text-sm leading-relaxed text-muted-foreground" role="status">
        Finney did not answer this read. {status.message.trim()} The snapshot labelled above is what the engine prices.{" "}
        <button
          type="button"
          className="text-gold underline underline-offset-4 hover:text-foreground"
          onClick={() => void loadLive()}
        >
          Read finney again
        </button>
      </p>
    ) : status.kind === "error" ? (
      <ErrorState
        title="Live read failed"
        message={`${status.message} ${snap ? "Nothing below is invented: it is the snapshot labelled above." : "There is no snapshot of this subnet to show."}`}
        onRetry={() => void loadLive()}
      />
    ) : null;

  if (!snap || !model || !params) {
    return (
      <div className="space-y-6">
        {header}
        {statusLine}
        {status.kind === "idle" ? (
          <EmptyState
            title={`No snapshot for SN ${netuid} yet`}
            body={`SN ${netuid} is not on the bench, so there is no bundled sample. Read it live from finney to price it.`}
            href={`/subnets/${netuid}?live=1`}
            cta={`Read SN ${netuid} from finney`}
            onAction={() => void loadLive()}
          />
        ) : null}
      </div>
    );
  }

  const tgt = model.tgt;
  const maxSweep = 1;
  const topMiners = [...model.miners].sort((a, b) => snap.chainIncentive[b] - snap.chainIncentive[a]);
  const compare = topMiners.slice(0, 24);
  const cmpMax = Math.max(...compare.map((u) => Math.max(snap.chainIncentive[u], model.chainEpoch.incentive[u])), 1e-9);
  const validators = snap.permit.map((p, i) => (p ? i : -1)).filter((i) => i >= 0).sort((a, b) => snap.stake[b] - snap.stake[a]);
  const heatCols = topMiners.includes(tgt) ? topMiners.slice(0, 96) : topMiners.slice(0, 95).concat(tgt);
  const coalition = new Set(price?.coalition ?? []);

  return (
    <div className="space-y-6">
      {header}
      {statusLine}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Scenario</CardTitle>
            <CardDescription>
              Chain values: kappa {snap.params.kappa.toFixed(2)}, bonds penalty {snap.params.bondsPenalty.toFixed(2)}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="text-sm">
              Target miner <span className="font-display text-xl text-primary">UID {tgt}</span>
              <span className="block text-xs text-muted-foreground">
                chain rank {topMiners.indexOf(tgt) + 1} of {topMiners.length}. Pick another in the miner list.
              </span>
            </p>
            <Slider label="kappa" min={0.3} max={0.8} step={0.01} value={kappa} onValueChange={setKappa} format={(v) => v.toFixed(2)} hint="Stake share that must agree before a weight counts." />
            <Slider label="bonds penalty" min={0} max={1} step={0.05} value={bp} onValueChange={setBp} format={(v) => v.toFixed(2)} hint="Moves the coalition's dividends, not the incentive capture." />
            <Slider label="goal: top N" min={1} max={20} step={1} value={topN} onValueChange={setTopN} />
            <Button variant="secondary" className="w-full" onClick={() => setArmed(true)} disabled={armed}>
              {armed ? "Repricing as you move the sliders" : "Find the cheapest collusion"}
            </Button>
          </CardContent>
        </Card>

        <Card aria-live="polite" className="ponderis-rise">
          <CardHeader>
            <span className="text-xs uppercase tracking-[0.18em] text-gold">Collusion price</span>
            {engine.failed ? (
              <ErrorState
                title="Pricing failed"
                message="The engine could not price this scenario. Move a slider to try again."
                onRetry={engine.retry}
              />
            ) : !armed ? (
              <h2 className="text-3xl leading-snug">
                Press the button to search coalitions for UID {tgt}. The engine runs the epoch in this tab.
              </h2>
            ) : !price ? (
              <h2 className="text-3xl leading-snug">Searching coalitions for UID {tgt}.</h2>
            ) : price.coalition.length === 0 ? (
              <h2 className="text-3xl leading-snug">
                {price.feasible
                  ? `UID ${price.targetUid} is already inside the top ${price.topN}.`
                  : `No coalition of active validators lifts UID ${price.targetUid} into the top ${price.topN}.`}
              </h2>
            ) : (
              <h2 className="text-3xl leading-snug md:text-4xl">
                {price.coalition.length} validator{price.coalition.length === 1 ? "" : "s"} with{" "}
                <em className="text-primary">{pct(price.shareOfTotal)}</em> of stake move UID {price.targetUid}{" "}
                {price.baseIncentive <= 0 ? "from zero incentive" : `from rank ${price.baseRank}`} to rank {price.newRank}.
              </h2>
            )}
            {!engine.failed && price && price.coalition.length > 0 && priced ? (
              <PriceGauge share={price.shareOfTotal} coalitionSize={price.coalition.length} kappa={priced.kappa} />
            ) : null}
            {!engine.failed && engine.pricePending ? (
              <p className="text-sm text-muted-foreground" role="status">
                Repricing in a background thread
              </p>
            ) : null}
          </CardHeader>
          {!engine.failed && price && priced && price.coalition.length > 0 ? (
            <CardContent className="space-y-4 text-sm">
              <p className="max-w-[68ch] leading-relaxed text-muted-foreground">
                The coalition holds {pct(price.shareOfActive)} of active stake against kappa {priced.kappa.toFixed(2)} and
                diverts {pct(price.divertedWeight)} of its weight to the target. Its dividend share goes from{" "}
                {pct(price.coalitionDividendsBefore)} to {pct(price.coalitionDividendsAfter)} at bonds penalty{" "}
                {priced.bondsPenalty.toFixed(2)}. {price.epochsRun} epochs simulated.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {price.coalition.map((u) => (
                  <Badge key={u} variant="secondary">
                    UID {u}, {pct(model.chainEpoch.activeStake[u])} active stake
                  </Badge>
                ))}
              </div>
            </CardContent>
          ) : null}
          {!engine.failed && armed && !sweep && engine.sweepPending ? (
            <CardContent>
              <p className="text-sm text-muted-foreground" role="status">
                Computing the kappa staircase (11 prices) in a background thread.
              </p>
            </CardContent>
          ) : null}
          {!engine.failed && sweep ? (
            <CardContent>
              <figure>
                <figcaption className="mb-2 text-sm text-muted-foreground">
                  Takeover price as kappa moves (share of all validator stake). Current kappa in coral.
                </figcaption>
                <div className="overflow-x-auto">
                <div className="min-w-[20rem]">
                <div className="relative ml-7 flex h-40 items-end gap-[2px] border-b border-l border-border pl-1">
                  {[0.25, 0.5, 0.75].map((g) => (
                    <div key={g} className="pointer-events-none absolute inset-x-0 border-t border-border/50" style={{ bottom: `${g * 100}%` }}>
                      <span className="absolute -left-1 -translate-x-full -translate-y-1/2 text-[10px] text-muted-foreground">{g * 100}%</span>
                    </div>
                  ))}
                  {sweep.map((s) => {
                    const h = s.result.coalition.length > 0 ? s.result.shareOfTotal / maxSweep : 0;
                    const isCurrent = Math.abs(s.kappa - dKappa) < 0.026;
                    return (
                      <div
                        key={s.kappa}
                        title={`kappa ${s.kappa.toFixed(2)}: ${s.result.coalition.length > 0 ? `${pct(s.result.shareOfTotal)} of stake, ${s.result.coalition.length} validators` : "not reachable"}`}
                        className="group relative flex h-full flex-1 items-end"
                      >
                        <div
                          className={cn("w-full rounded-t-md transition-[height] duration-300", isCurrent ? "bg-primary" : "bg-gold/55 group-hover:bg-gold")}
                          style={{ height: `${Math.max(h * 100, s.result.coalition.length > 0 ? 2 : 0)}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="ml-7 mt-1 flex gap-[2px] pl-1 text-[10px] text-muted-foreground">
                  {sweep.map((s) => (
                    <span key={s.kappa} className="flex-1 text-center tabular-nums">
                      {s.kappa.toFixed(2)}
                    </span>
                  ))}
                </div>
                </div>
                </div>
              </figure>
            </CardContent>
          ) : null}
        </Card>
      </div>

      <SceneSlot n={4}
        alt="A long glasshouse bench at dusk where two rows of seedlings, gold and coral, grow to matching heights under one thin gold rule"
        width={1280}
        height={420}
        className="rounded-md border border-border"
      />

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Engine against the chain</CardTitle>
            <CardDescription>
              Incentive for the 24 strongest miners at the chain&apos;s own hyperparameters.
              {snap.source === "sample" ? " Sample chain vector is u16-rounded engine output." : ""}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={model.accuracy.spearman > 0.95 ? "ok" : "warn"}>Spearman {model.accuracy.spearman.toFixed(3)}</Badge>
            <Badge variant={model.accuracy.l1 < 0.05 ? "ok" : "warn"}>L1 error {model.accuracy.l1.toFixed(4)}</Badge>
            <Badge variant={model.accuracy.drifting.length === 0 ? "ok" : "warn"}>{model.accuracy.drifting.length} drifting UIDs</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-md bg-gold" />chain</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-md bg-primary" />engine</span>
          </div>
          <div className="overflow-x-auto">
          <div className="min-w-[28rem]">
          <div className="flex h-36 items-end gap-1 border-b border-border">
            {compare.map((u) => (
              <div key={u} className="flex h-full flex-1 items-end gap-[2px]" title={`UID ${u}: chain ${pct(snap.chainIncentive[u], 2)}, engine ${pct(model.chainEpoch.incentive[u], 2)}`}>
                <div className="flex-1 rounded-t-md bg-gold" style={{ height: `${(snap.chainIncentive[u] / cmpMax) * 100}%` }} />
                <div className="flex-1 rounded-t-md bg-primary" style={{ height: `${(model.chainEpoch.incentive[u] / cmpMax) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-1 text-[10px] text-muted-foreground">
            {compare.map((u) => (
              <span key={u} className="flex-1 truncate text-center tabular-nums">{u}</span>
            ))}
          </div>
          </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Weight matrix</CardTitle>
            <CardDescription>
              Rows: validators by stake ({validators.length}). Columns: top miners by chain incentive, target outlined.
              Darker coral means more weight. Idle rows are faded; coalition rows are marked in gold.
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="inline-grid gap-px" style={{ gridTemplateColumns: `3.5rem repeat(${heatCols.length}, 0.5rem)` }}>
              {validators.flatMap((v) => {
                const row = snap.weights[v];
                const rowMax = Math.max(...heatCols.map((c) => row[c]), 1e-9);
                return [
                  <span key={`l${v}`} className={cn("pr-1 text-right text-[10px] leading-[0.5rem] tabular-nums", coalition.has(v) ? "text-gold" : "text-muted-foreground", !snap.active[v] && "opacity-50")}>
                    {v}
                  </span>,
                  ...heatCols.map((c) => (
                    <span
                      key={`${v}-${c}`}
                      title={`validator ${v} to UID ${c}: ${(row[c] * 100).toFixed(2)}%`}
                      className={cn("h-2 w-2", c === tgt && "outline outline-1 outline-foreground", !snap.active[v] && "opacity-40")}
                      style={{ backgroundColor: `color-mix(in oklab, var(--coral) ${Math.round((row[c] / rowMax) * 100)}%, var(--deep))` }}
                    />
                  )),
                ];
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Miners</CardTitle>
            <CardDescription>Chain rank order. Pick a target.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="max-h-[26rem] space-y-1 overflow-y-auto pr-1 text-sm">
              {topMiners.map((u, i) => (
                <li key={u}>
                  <Button
                    variant={u === tgt ? "secondary" : "ghost"}
                    size="sm"
                    className="w-full justify-between"
                    aria-pressed={u === tgt}
                    onClick={() => setTarget(u)}
                  >
                    <span>
                      #{i + 1} UID {u}
                    </span>
                    <span className="tabular-nums">{pct(snap.chainIncentive[u], 2)}</span>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
