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
import { ChainReadError, HINTS, toFailure } from "../lib/errors";
import { netuidParamSchema, snapshotSchema } from "../lib/schemas";
import { pct, summarize } from "../lib/summary";
import type { Snapshot, SubnetSummary } from "../lib/types";
import type { CollusionResult } from "../lib/yuma";

// Eight netuids at 2 to 5 s each fit well inside this; the per-read guard below still
// stops early when the RPC is slow, so the script never hangs.
const DEADLINE_MS = 150_000;
/** Spearman the demo netuid needs, so the price on screen comes from an engine that agrees with the chain. */
const DEMO_MIN_SPEARMAN = 0.95;
const SNAPSHOT_DIR = path.join(process.cwd(), "public", "snapshots");
const MIN_REMAINING_FOR_READ_MS = 40_000;
const RESERVED_FOR_TESTS_MS = 25_000;
const VITEST_TIMEOUT_MS = 60_000;

const ROOT = process.cwd();
const README = path.join(ROOT, "README.md");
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
  at50: SubnetSummary;
  at60: SubnetSummary;
  moves: boolean;
}

async function liveReadBlock(): Promise<{ body: string; summary: string; scanned: ScanRow[]; recorded: number[] }> {
  const netuids = PROOF_NETUIDS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const header = [
    "| netuid | block | UIDs | endpoint | read ms | Spearman | L1 | price at kappa 0.50 | price at kappa 0.60 | moves with kappa | engine ms |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const blanks = " | | | | | | | | | |";
  const rows: string[] = [];
  const scanned: ScanRow[] = [];
  const recorded: number[] = [];
  let ok = 0;

  for (const raw of netuids) {
    const parsed = netuidParamSchema.safeParse(raw);
    if (!parsed.success) {
      rows.push(`| ${cell(raw)} | Not run in this build: invalid_input, ${HINTS.invalid_input}${blanks}`);
      continue;
    }
    const netuid = parsed.data;
    if (remaining() < MIN_REMAINING_FOR_READ_MS) {
      rows.push(`| ${netuid} | Not run in this build: the ${DEADLINE_MS / 1000} s proof deadline was reached before this read.${blanks}`);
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
      scanned.push({ netuid, block: snap.block, spearman: at50.spearman, at50, at60, moves });
      if (recordSnapshot(snap)) recorded.push(netuid);
      rows.push(
        `| ${netuid} | #${snap.block.toLocaleString("en-US")} | ${snap.n} | ${cell(snap.endpoint ?? "unknown")} | ${ms} | ${at50.spearman.toFixed(3)} | ${at50.l1.toFixed(4)} | ${cell(priceCell(at50.price))} | ${cell(priceCell(at60.price))} | ${moves ? "yes" : "no"} | ${engineMs} |`
      );
      ok++;
    } catch (e) {
      const f = toFailure(e);
      rows.push(`| ${netuid} | Not run in this build: ${f.error}, ${f.hint}${blanks}`);
    }
  }

  const when = new Date().toISOString().slice(0, 16).replace("T", " ");
  const body = [
    `Live reads by \`npm run proof\` at ${when} UTC. Spearman and L1 compare engine incentive with the chain's \`Incentive\` vector at the chain's own hyperparameters. Prices use the default target (a near-zero miner) and goal top 5. "moves with kappa" is yes when the two prices differ. "engine ms" is the wall time of the two pricing runs. Each successful read is recorded to \`public/snapshots/sn<netuid>.json\` (recorded this run: ${recorded.length > 0 ? recorded.map((n) => `SN ${n}`).join(", ") : "none"}).`,
    "",
    ...header,
    ...rows,
  ].join("\n");
  return { body, summary: `live-read: ${ok} of ${netuids.length} netuids read from finney`, scanned, recorded };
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

async function main() {
  let live: { body: string; summary: string; scanned: ScanRow[] };
  try {
    live = await liveReadBlock();
  } catch (e) {
    const line = `Not run in this build: ${toFailure(e).error}, ${toFailure(e).hint}`;
    live = { body: line, summary: `live-read: ${line}`, scanned: [] };
  }
  const demo = demoNetuidBlock(live.scanned);

  let tests: { body: string; summary: string };
  try {
    tests = engineTestsBlock();
  } catch {
    const line = "Not run in this build: vitest could not be started.";
    tests = { body: line, summary: `engine-tests: ${line}` };
  }

  try {
    let readme = readFileSync(README, "utf8");
    readme = writeBlock(readme, "live-read", live.body);
    readme = writeBlock(readme, "demo-netuid", demo.body);
    readme = writeBlock(readme, "engine-tests", tests.body);
    writeFileSync(README, readme);
  } catch {
    console.log("proof: README.md could not be updated");
  }

  console.log(live.summary);
  console.log(demo.summary);
  console.log(tests.summary);
}

main()
  .catch(() => console.log("proof: Not run in this build: unexpected failure"))
  // A read that lost the deadline race may still hold a socket open; exit explicitly.
  .finally(() => process.exit(0));
