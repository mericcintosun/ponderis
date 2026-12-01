// npm run seed: writes fixtures/bench.json, the interop artifact for diffing the
// bench against Python yuma-simulation. Build-time only; it never runs on Vercel.
// Deterministic: no clock reads, no randomness beyond the fixed sample seeds, so two
// runs on a clean checkout produce byte-identical output.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { findSubnet, runs, sampleSnapshot, subnets } from "../lib/data/seed";
import { summarize } from "../lib/summary";

const bench = subnets.map((s) => ({ ...summarize(sampleSnapshot(s)), commitReveal: s.commitReveal }));

const runEntries = runs.flatMap((run) => {
  const seed = findSubnet(run.netuid);
  if (!seed) return [];
  const summary = summarize(sampleSnapshot(seed), {
    target: run.target,
    topN: run.topN,
    params: { kappa: run.kappa, bondsPenalty: run.bondsPenalty },
  });
  return [{ run, summary }];
});

const out = {
  tool: "ponderis",
  source: "sample",
  subnets: bench,
  runs: runEntries,
};

const dir = join(process.cwd(), "fixtures");
mkdirSync(dir, { recursive: true });
const file = join(dir, "bench.json");
writeFileSync(file, JSON.stringify(out, null, 2) + "\n");

console.log(`seed: wrote ${bench.length} subnets and ${runEntries.length} runs to fixtures/bench.json`);
