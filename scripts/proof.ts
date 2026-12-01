// npm run proof: reads finney live for each netuid in PROOF_NETUIDS, runs the engine
// on the result, runs the Vitest suite, and writes the results into README.md between
// the PROOF markers. Each successful read is also recorded, after a snapshotSchema check,
// to public/snapshots/sn<netuid>.json: the workbench shows that file while a live read is
// in flight and falls back to it when finney does not answer. Failed reads write nothing.
// It never invents numbers and exits 0 on every handled failure: a failed step becomes a
// "Not run in this build: ..." line.
//
// Relative imports only, so tsx runs it without path alias support.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { readSnapshotWithRetry } from "../lib/chain/read-snapshot";
import { DEMO_NETUID, PROOF_NETUIDS } from "../lib/config";
import { minerUids } from "../lib/data/seed";
import { ChainReadError, HINTS, toFailure } from "../lib/errors";
import { netuidParamSchema, snapshotSchema } from "../lib/schemas";
import { blockLabel, pct, summarize, toInput } from "../lib/summary";
import type { Snapshot, SubnetSummary } from "../lib/types";
import { compareToChain, kappaSweep, runEpoch, type CollusionResult } from "../lib/yuma";

// Eight netuids at 2 to 5 s each fit well inside this; the per-read guard below still
// stops early when the RPC is slow, so the script never hangs.
const DEADLINE_MS = 150_000;
/** Spearman the demo netuid needs, so the price on screen comes from an engine that agrees with the chain. */
const DEMO_MIN_SPEARMAN = 0.95;
const SNAPSHOT_DIR = path.join(process.cwd(), "public", "snapshots");
const MIN_REMAINING_FOR_READ_MS = 40_000;
const RESERVED_FOR_TESTS_MS = 25_000;
const VITEST_TIMEOUT_MS = 60_000;
/** Kappa values of the README kappa-sweep table, the same range as the workbench staircase. */
const SWEEP_KAPPAS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
/** Spearman at or above this prints as 1.000, so the ranking matches the chain exactly. */
const EXACT_SPEARMAN = 0.9995;

const ROOT = process.cwd();
const README = path.join(ROOT, "README.md");
const SUBMISSION = path.join(ROOT, "SUBMISSION.md");
const started = Date.now();
const remaining = () => DEADLINE_MS - (Date.now() - started);

const BEGIN = (key: string) => `<!-- PROOF:BEGIN ${key} -->`;
const END = (key: string) => `<!-- PROOF:END ${key} -->`;

function withDeadline<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const t = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new ChainReadError("upstream_timeout", "proof deadline")), Math.max(ms, 0));
  });
  return Promise.race([p, t]).finally(() => clearTimeout(timer));
}

function priceCell(p: CollusionResult): string {
  if (p.coalition.length > 0) {
    return `${pct(p.shareOfTotal)} (${p.coalition.length} validator${p.coalition.length === 1 ? "" : "s"}, UID ${p.targetUid} to rank ${p.newRank})`;
  }
  return p.feasible ? `UID ${p.targetUid} already in top ${p.topN}` : `No coalition reaches top ${p.topN}`;
}

const cell = (s: string) => s.replace(/\|/g, "/");

/** True when the two prices differ: a coalition appears or vanishes, or its stake share changes. */
function movesWithKappa(a: CollusionResult, b: CollusionResult): boolean {
  if (a.feasible !== b.feasible) return true;
  if (a.coalition.length !== b.coalition.length) return true;
  return Math.abs(a.shareOfTotal - b.shareOfTotal) > 1e-9;
}

/** Both kappas produce a real coalition price (not "already in top N", not "no coalition"). */
const priced = (p: CollusionResult) => p.feasible && p.coalition.length > 0;

/**
 * Validate a live read with snapshotSchema and record it for the workbench fallback.
 * Script-time write only; the app never writes files. Returns false when it wrote nothing.
 */
function recordSnapshot(snap: Snapshot): boolean {
  const parsed = snapshotSchema.safeParse(snap);
  if (!parsed.success) return false;
  try {
    mkdirSync(SNAPSHOT_DIR, { recursive: true });
    writeFileSync(path.join(SNAPSHOT_DIR, `sn${snap.netuid}.json`), JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

interface ScanRow {
  netuid: number;
  block: number;
  spearman: number;
  l1: number;
  /** UIDs where engine and chain incentive differ by more than 0.005 (lib/yuma.ts Accuracy). */
  drifting: number;
  at50: SubnetSummary;
  at60: SubnetSummary;
  moves: boolean;
  /** The live read itself, kept for the kappa sweep on the demo netuid. */
  snap?: Snapshot;
}

/** One row of the accuracy-summary table: scanned values, or the reason the read did not happen. */
type AccuracyRow = { netuid: string; row: ScanRow | null; reason: string };

async function liveReadBlock(): Promise<{
  body: string;
  summary: string;
  scanned: ScanRow[];
  recorded: number[];
  accuracy: AccuracyRow[];
}> {
  const netuids = PROOF_NETUIDS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const header = [
    "| netuid | block | UIDs | endpoint | read ms | Spearman | L1 | drifting UIDs | price at kappa 0.50 | price at kappa 0.60 | moves with kappa | engine ms |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  // Ten empty cells after the netuid and the reason cell: twelve columns in all.
  const blanks = " | | | | | | | | | | |";
  const rows: string[] = [];
  const scanned: ScanRow[] = [];
  const recorded: number[] = [];
  const accuracy: AccuracyRow[] = [];
  let ok = 0;

  for (const raw of netuids) {
    const parsed = netuidParamSchema.safeParse(raw);
    if (!parsed.success) {
      const reason = `Not run in this build: invalid_input, ${HINTS.invalid_input}`;
      rows.push(`| ${cell(raw)} | ${reason}${blanks}`);
      accuracy.push({ netuid: cell(raw), row: null, reason });
      continue;
    }
    const netuid = parsed.data;
    if (remaining() < MIN_REMAINING_FOR_READ_MS) {
      const reason = `Not run in this build: the ${DEADLINE_MS / 1000} s proof deadline was reached before this read.`;
      rows.push(`| ${netuid} | ${reason}${blanks}`);
      accuracy.push({ netuid: String(netuid), row: null, reason });
      continue;
    }
    const t0 = Date.now();
    try {
      const snap: Snapshot = await withDeadline(readSnapshotWithRetry(netuid), remaining() - RESERVED_FOR_TESTS_MS);
      const ms = Date.now() - t0;
      const e0 = performance.now();
      const at50 = summarize(snap, { params: { kappa: 0.5 } });
      const at60 = summarize(snap, { params: { kappa: 0.6 } });
      const engineMs = Math.round(performance.now() - e0);
      const moves = movesWithKappa(at50.price, at60.price);
      // Same accuracy epoch summarize runs (chain's own hyperparameters), kept here for the drifting list.
      const drifting = compareToChain(runEpoch(toInput(snap), snap.params).incentive, snap.chainIncentive, minerUids(snap))
        .drifting.length;
      const row: ScanRow = {
        netuid,
        block: snap.block,
        spearman: at50.spearman,
        l1: at50.l1,
        drifting,
        at50,
        at60,
        moves,
        snap: netuid === DEMO_NETUID ? snap : undefined,
      };
      scanned.push(row);
      accuracy.push({ netuid: String(netuid), row, reason: "" });
      if (recordSnapshot(snap)) recorded.push(netuid);
      rows.push(
        `| ${netuid} | ${blockLabel(snap.block)} | ${snap.n} | ${cell(snap.endpoint ?? "unknown")} | ${ms} | ${at50.spearman.toFixed(3)} | ${at50.l1.toFixed(4)} | ${drifting} | ${cell(priceCell(at50.price))} | ${cell(priceCell(at60.price))} | ${moves ? "yes" : "no"} | ${engineMs} |`
      );
      ok++;
    } catch (e) {
      const f = toFailure(e);
      const reason = `Not run in this build: ${f.error}, ${f.hint}`;
      rows.push(`| ${netuid} | ${reason}${blanks}`);
      accuracy.push({ netuid: String(netuid), row: null, reason });
    }
  }

  const when = new Date().toISOString().slice(0, 16).replace("T", " ");
  const body = [
    `Live reads by \`npm run proof\` at ${when} UTC. Spearman and L1 compare engine incentive with the chain's \`Incentive\` vector at the chain's own hyperparameters. Prices use the default target (a near-zero miner) and goal top 5. "moves with kappa" is yes when the two prices differ. "engine ms" is the wall time of the two pricing runs. Each successful read is recorded to \`public/snapshots/sn<netuid>.json\` (recorded this run: ${recorded.length > 0 ? recorded.map((n) => `SN ${n}`).join(", ") : "none"}).`,
    "",
    ...header,
    ...rows,
  ].join("\n");
  return { body, summary: `live-read: ${ok} of ${netuids.length} netuids read from finney`, scanned, recorded, accuracy };
}

/** The short accuracy table that sits under the Live line at the top of the README, plus the test count. */
function accuracySummaryBlock(accuracy: AccuracyRow[], testsBody: string): { body: string; summary: string } {
  const testsLine = testsBody.trim().split("\n")[0] ?? "Not run in this build: vitest could not be started.";
  if (accuracy.length === 0) {
    const line = "Not run in this build: no netuid was read from finney in this run.";
    return { body: [line, "", testsLine].join("\n"), summary: `accuracy-summary: ${line}` };
  }
  const rows = accuracy.map(({ netuid, row, reason }) =>
    row
      ? `| ${row.netuid} | ${blockLabel(row.block)} | ${row.spearman.toFixed(3)} | ${row.l1.toFixed(4)} | ${row.drifting} | ${whyCell(row)} |`
      : `| ${netuid} | ${reason} | | | | |`
  );
  const read = accuracy.flatMap((a) => (a.row ? [a.row] : []));
  const exact = read.filter((r) => r.spearman >= EXACT_SPEARMAN).length;
  const off = read.length - exact;
  const matchLine =
    off > 0
      ? `${exact} of ${read.length} subnets match chain ranking exactly (Spearman 1.000); the ${off} that drift are explained in Known limits.`
      : `${exact} of ${read.length} subnets match chain ranking exactly (Spearman 1.000).`;
  const body = [
    "Engine against chain `Incentive` on live finney reads by `npm run proof` (full table in [Proof](#proof)). Low Spearman rows stay in the table.",
    "",
    "| netuid | block | Spearman | L1 | drifting UIDs | why |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
    ...(read.length > 0 ? [matchLine, ""] : []),
    testsLine,
  ].join("\n");
  return { body, summary: `accuracy-summary: ${read.length} of ${accuracy.length} rows, ${exact} match chain ranking exactly` };
}

/**
 * The "why" cell of the accuracy table, from the measured values only. The root stake cause
 * is a suspicion (it is the largest known gap, see README Known limits), not a measurement.
 */
function whyCell(row: ScanRow): string {
  if (row.spearman >= EXACT_SPEARMAN) {
    return row.drifting === 0
      ? "matches chain"
      : `ranking matches, ${row.drifting} UID${row.drifting === 1 ? "" : "s"} drift in value, see Known limits`;
  }
  return "suspected: root stake not weighted (tao_weight), see Known limits";
}

/** One line for SUBMISSION.md section 5: the demo netuid's accuracy from this run. */
function demoAccuracyBlock(scanned: ScanRow[]): { body: string; summary: string } {
  const r = scanned.find((s) => s.netuid === DEMO_NETUID);
  const line = r
    ? `SN ${r.netuid} at block ${blockLabel(r.block)}: Spearman ${r.spearman.toFixed(3)}, L1 ${r.l1.toFixed(4)} against chain Incentive.`
    : `Not run in this build: SN ${DEMO_NETUID} was not read from finney in this run.`;
  return { body: line, summary: `demo-accuracy: ${line}` };
}

/**
 * README "For subnet designers": the greedy price on the demo netuid's live read across
 * SWEEP_KAPPAS, at the demo target and goal, then two sentences: where the coalition first
 * grows, and the idle stake share that lowers the price.
 */
function kappaSweepBlock(scanned: ScanRow[]): { body: string; summary: string } {
  const r = scanned.find((s) => s.netuid === DEMO_NETUID);
  if (!r || !r.snap) {
    const line = `Not run in this build: SN ${DEMO_NETUID} was not read from finney in this run.`;
    return { body: line, summary: `kappa-sweep: ${line}` };
  }
  const snap = r.snap;
  const { target, topN } = r.at50;
  const sweep = kappaSweep(toInput(snap), snap.params, target, topN, SWEEP_KAPPAS);
  const count = (p: CollusionResult) => p.coalition.length;
  const share = (p: CollusionResult) => (count(p) > 0 ? pct(p.shareOfTotal) : "no coalition");
  const rows = sweep.map(({ kappa, result: p }) => {
    if (count(p) > 0) return `| ${kappa.toFixed(2)} | ${count(p)} | ${pct(p.shareOfTotal)} |`;
    const why = p.feasible ? `already in top ${topN}` : `no coalition reaches top ${topN}`;
    return `| ${kappa.toFixed(2)} | ${why} | |`;
  });

  const jump = sweep.findIndex((s, i) => i > 0 && count(s.result) > count(sweep[i - 1].result));
  const first =
    jump > 0
      ? `The price first jumps at kappa ${sweep[jump].kappa.toFixed(2)}: the coalition grows from ${count(sweep[jump - 1].result)} to ${count(sweep[jump].result)} validator${count(sweep[jump].result) === 1 ? "" : "s"}, and its stake share from ${share(sweep[jump - 1].result)} to ${share(sweep[jump].result)}.`
      : `The coalition size does not grow anywhere between kappa ${SWEEP_KAPPAS[0].toFixed(2)} and ${SWEEP_KAPPAS[SWEEP_KAPPAS.length - 1].toFixed(2)} on this read.`;
  const second = `Idle validators hold ${pct(r.at50.idleStakeShare)} of validator stake on this read; they do not vote, so kappa is measured against active stake, and every point of idle stake lowers the price as a share of all stake.`;

  const body = [
    `Live finney read recorded by \`npm run proof\`, SN ${r.netuid} block ${blockLabel(r.block)}, target UID ${target}, goal top ${topN}.`,
    "",
    "| kappa | coalition validators | stake share |",
    "| --- | --- | --- |",
    ...rows,
    "",
    `${first} ${second}`,
  ].join("\n");
  return { body, summary: `kappa-sweep: SN ${r.netuid}, ${sweep.length} kappa values` };
}

/** Name the first scanned netuid where the price exists at both kappas, moves, and the engine agrees with the chain. */
function demoNetuidBlock(scanned: ScanRow[]): { body: string; summary: string } {
  const pick = scanned.find((r) => priced(r.at50.price) && priced(r.at60.price) && r.moves && r.spearman >= DEMO_MIN_SPEARMAN);
  if (pick) {
    const p50 = pick.at50.price;
    const p60 = pick.at60.price;
    // A target with zero engine incentive ties with every non-earner, so its rank is not a real place.
    const from = p50.baseIncentive > 0 ? `from rank ${p50.baseRank}` : "from zero incentive";
    const body = [
      `Demo netuid: **SN ${pick.netuid}** (block #${pick.block.toLocaleString("en-US")}, Spearman ${pick.spearman.toFixed(3)}).`,
      "",
      `Target UID ${pick.at50.target}, goal top ${pick.at50.topN}. At kappa 0.50, ${p50.coalition.length} validator${p50.coalition.length === 1 ? "" : "s"} with ${pct(p50.shareOfTotal)} of stake move it ${from} to rank ${p50.newRank}. At kappa 0.60 it takes ${p60.coalition.length} validator${p60.coalition.length === 1 ? "" : "s"} with ${pct(p60.shareOfTotal)}.`,
      "",
      `Open \`/subnets/${pick.netuid}?live=1&k=0.50&target=${pick.at50.target}&top=${pick.at50.topN}\` and drag kappa to 0.60.`,
      ...(pick.netuid !== DEMO_NETUID
        ? ["", `Rail CTA still points at SN ${DEMO_NETUID}; update DEMO_NETUID in lib/config.ts.`]
        : []),
    ].join("\n");
    return { body, summary: `demo-netuid: SN ${pick.netuid}` };
  }

  let reason: string;
  if (scanned.length === 0) reason = "no netuid was read from finney in this run.";
  else {
    const goodFit = scanned.filter((r) => r.spearman >= DEMO_MIN_SPEARMAN);
    const pricedBoth = scanned.filter((r) => priced(r.at50.price) && priced(r.at60.price));
    const moving = scanned.filter((r) => r.moves);
    reason =
      `${scanned.length} netuid${scanned.length === 1 ? "" : "s"} read; ${goodFit.length} with Spearman at least ${DEMO_MIN_SPEARMAN}, ` +
      `${pricedBoth.length} with a coalition price at both kappas, ${moving.length} where the price moves with kappa, none with all three.`;
  }
  const line = `No scanned netuid qualifies in this build: ${reason}`;
  return { body: line, summary: `demo-netuid: ${line}` };
}

function engineTestsBlock(): { body: string; summary: string } {
  const entry = path.join(ROOT, "node_modules", "vitest", "vitest.mjs");
  if (!existsSync(path.join(ROOT, "node_modules", "vitest")) || !existsSync(entry)) {
    const line = "Not run in this build: vitest is not installed.";
    return { body: line, summary: `engine-tests: ${line}` };
  }
  const timeout = Math.max(Math.min(VITEST_TIMEOUT_MS, remaining()), 5_000);
  const r = spawnSync(process.execPath, [entry, "run", "--reporter=json"], {
    cwd: ROOT,
    encoding: "utf8",
    timeout,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.error) {
    const line = `Not run in this build: vitest did not finish within ${Math.round(timeout / 1000)} s.`;
    return { body: line, summary: `engine-tests: ${line}` };
  }
  const out = r.stdout ?? "";
  const a = out.indexOf("{");
  const b = out.lastIndexOf("}");
  try {
    if (a < 0 || b <= a) throw new Error("no json");
    const report = JSON.parse(out.slice(a, b + 1)) as { numPassedTests?: number; numTotalTests?: number };
    if (typeof report.numPassedTests !== "number" || typeof report.numTotalTests !== "number") throw new Error("no counts");
    const line = `${report.numPassedTests} of ${report.numTotalTests} tests passed (\`npm test\`, Vitest, files in \`tests/\`).`;
    return { body: line, summary: `engine-tests: ${report.numPassedTests} of ${report.numTotalTests} tests passed` };
  } catch {
    const line = "Not run in this build: the Vitest JSON report did not parse.";
    return { body: line, summary: `engine-tests: ${line}` };
  }
}

/** Replace the text between a marker pair, or add the pair in a "## Proof" section. */
function writeBlock(readme: string, key: string, body: string): string {
  const begin = BEGIN(key);
  const end = END(key);
  const i = readme.indexOf(begin);
  const j = readme.indexOf(end);
  if (i >= 0 && j > i) return `${readme.slice(0, i + begin.length)}\n${body}\n${readme.slice(j)}`;

  const block = `${begin}\n${body}\n${END(key)}\n`;
  const anchor = "## Prior work disclosure";
  const at = readme.indexOf(anchor);
  const section = readme.includes("## Proof") ? `${block}\n` : `## Proof\n\n${block}\n`;
  if (at >= 0) return `${readme.slice(0, at)}${section}${readme.slice(at)}`;
  return `${readme.trimEnd()}\n\n${section}`;
}

/** Write a block only where its marker pair already exists; used for files without a "## Proof" section. */
function writeExistingBlock(text: string, key: string, body: string): string {
  return text.includes(BEGIN(key)) && text.includes(END(key)) ? writeBlock(text, key, body) : text;
}

async function main() {
  let live: { body: string; summary: string; scanned: ScanRow[]; accuracy: AccuracyRow[] };
  try {
    live = await liveReadBlock();
  } catch (e) {
    const line = `Not run in this build: ${toFailure(e).error}, ${toFailure(e).hint}`;
    live = { body: line, summary: `live-read: ${line}`, scanned: [], accuracy: [] };
  }
  const demo = demoNetuidBlock(live.scanned);
  const demoAcc = demoAccuracyBlock(live.scanned);
  let sweep: { body: string; summary: string };
  try {
    sweep = kappaSweepBlock(live.scanned);
  } catch (e) {
    const line = `Not run in this build: the kappa sweep failed (${toFailure(e).error}).`;
    sweep = { body: line, summary: `kappa-sweep: ${line}` };
  }

  let tests: { body: string; summary: string };
  try {
    tests = engineTestsBlock();
  } catch {
    const line = "Not run in this build: vitest could not be started.";
    tests = { body: line, summary: `engine-tests: ${line}` };
  }
  const acc = accuracySummaryBlock(live.accuracy, tests.body);

  try {
    let readme = readFileSync(README, "utf8");
    readme = writeBlock(readme, "live-read", live.body);
    readme = writeBlock(readme, "demo-netuid", demo.body);
    readme = writeBlock(readme, "engine-tests", tests.body);
    readme = writeBlock(readme, "accuracy-summary", acc.body);
    readme = writeBlock(readme, "kappa-sweep", sweep.body);
    writeFileSync(README, readme);
  } catch {
    console.log("proof: README.md could not be updated");
  }

  try {
    let submission = readFileSync(SUBMISSION, "utf8");
    submission = writeExistingBlock(submission, "demo-accuracy", demoAcc.body);
    writeFileSync(SUBMISSION, submission);
  } catch {
    console.log("proof: SUBMISSION.md could not be updated");
  }

  console.log(live.summary);
  console.log(demo.summary);
  console.log(tests.summary);
  console.log(acc.summary);
  console.log(demoAcc.summary);
  console.log(sweep.summary);
}

main()
  .catch(() => console.log("proof: Not run in this build: unexpected failure"))
  // A read that lost the deadline race may still hold a socket open; exit explicitly.
  .finally(() => process.exit(0));
