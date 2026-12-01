// npm run proof: reads finney live for each netuid in PROOF_NETUIDS, runs the engine
// on the result, runs the Vitest suite, and writes both results into README.md between
// the PROOF markers. It writes nothing else, never invents numbers, and exits 0 on every
// handled failure: a failed step becomes a "Not run in this build: ..." line.
//
// Relative imports only, so tsx runs it without path alias support.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readSnapshotWithRetry } from "../lib/chain/read-snapshot";
import { PROOF_NETUIDS } from "../lib/config";
import { ChainReadError, HINTS, toFailure } from "../lib/errors";
import { netuidParamSchema } from "../lib/schemas";
import { pct, summarize } from "../lib/summary";
import type { Snapshot } from "../lib/types";
import type { CollusionResult } from "../lib/yuma";

const DEADLINE_MS = 110_000;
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

async function liveReadBlock(): Promise<{ body: string; summary: string }> {
  const netuids = PROOF_NETUIDS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const header = [
    "| netuid | block | UIDs | endpoint | read ms | Spearman | L1 | price at kappa 0.50 | price at kappa 0.60 |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  const rows: string[] = [];
  let ok = 0;

  for (const raw of netuids) {
    const parsed = netuidParamSchema.safeParse(raw);
    if (!parsed.success) {
      rows.push(`| ${cell(raw)} | Not run in this build: invalid_input, ${HINTS.invalid_input} | | | | | | | |`);
      continue;
    }
    const netuid = parsed.data;
    if (remaining() < MIN_REMAINING_FOR_READ_MS) {
      rows.push(`| ${netuid} | Not run in this build: the 110 s proof deadline was reached before this read. | | | | | | | |`);
      continue;
    }
    const t0 = Date.now();
    try {
      const snap: Snapshot = await withDeadline(readSnapshotWithRetry(netuid), remaining() - RESERVED_FOR_TESTS_MS);
      const ms = Date.now() - t0;
      const at50 = summarize(snap, { params: { kappa: 0.5 } });
      const at60 = summarize(snap, { params: { kappa: 0.6 } });
      rows.push(
        `| ${netuid} | #${snap.block.toLocaleString("en-US")} | ${snap.n} | ${cell(snap.endpoint ?? "unknown")} | ${ms} | ${at50.spearman.toFixed(3)} | ${at50.l1.toFixed(4)} | ${cell(priceCell(at50.price))} | ${cell(priceCell(at60.price))} |`
      );
      ok++;
    } catch (e) {
      const f = toFailure(e);
      rows.push(`| ${netuid} | Not run in this build: ${f.error}, ${f.hint} | | | | | | | |`);
    }
  }

  const when = new Date().toISOString().slice(0, 16).replace("T", " ");
  const body = [
    `Live reads by \`npm run proof\` at ${when} UTC. Spearman and L1 compare engine incentive with the chain's \`Incentive\` vector at the chain's own hyperparameters. Prices use the default target (a near-zero miner) and goal top 5.`,
    "",
    ...header,
    ...rows,
  ].join("\n");
  return { body, summary: `live-read: ${ok} of ${netuids.length} netuids read from finney` };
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
  let live: { body: string; summary: string };
  try {
    live = await liveReadBlock();
  } catch (e) {
    const line = `Not run in this build: ${toFailure(e).error}, ${toFailure(e).hint}`;
    live = { body: line, summary: `live-read: ${line}` };
  }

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
    readme = writeBlock(readme, "engine-tests", tests.body);
    writeFileSync(README, readme);
  } catch {
    console.log("proof: README.md could not be updated");
  }

  console.log(live.summary);
  console.log(tests.summary);
}

main()
  .catch(() => console.log("proof: Not run in this build: unexpected failure"))
  // A read that lost the deadline race may still hold a socket open; exit explicitly.
  .finally(() => process.exit(0));
