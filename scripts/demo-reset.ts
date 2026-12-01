// npm run demo:reset: puts the demo back to a known state before a walk-through.
//
// 1. Regenerates fixtures/bench.json from the seed (same code as npm run seed).
// 2. Validates every recorded live read in public/snapshots/*.json with snapshotSchema
//    and prints which netuids have one.
// 3. Prints the one browser step: clear this browser's saved runs on /activity.
//
// The chain needs no reset: Ponderis only reads it. Live numbers move with the block and
// the UI always names the block, so a repeatable walk-through compares bench samples and
// recorded snapshots, not live reads.
//
// Relative imports only, so tsx runs it without path alias support.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { snapshotSchema } from "../lib/schemas";
import { writeBench } from "./seed";

const SNAPSHOT_DIR = path.join(process.cwd(), "public", "snapshots");

function checkRecorded(): { ok: Array<{ netuid: number; block: number }>; bad: string[] } {
  const ok: Array<{ netuid: number; block: number }> = [];
  const bad: string[] = [];
  if (!existsSync(SNAPSHOT_DIR)) return { ok, bad };
  for (const name of readdirSync(SNAPSHOT_DIR).filter((f) => f.endsWith(".json")).sort()) {
    try {
      const parsed = snapshotSchema.safeParse(JSON.parse(readFileSync(path.join(SNAPSHOT_DIR, name), "utf8")));
      const expected = /^sn(\d+)\.json$/.exec(name);
      if (parsed.success && expected && Number(expected[1]) === parsed.data.netuid && parsed.data.source === "live") {
        ok.push({ netuid: parsed.data.netuid, block: parsed.data.block });
      } else bad.push(name);
    } catch {
      bad.push(name);
    }
  }
  ok.sort((a, b) => a.netuid - b.netuid);
  return { ok, bad };
}

function main() {
  const bench = writeBench();
  console.log(`demo:reset: wrote ${bench.subnets} bench subnets and ${bench.runs} seeded runs to ${bench.file}`);

  const { ok, bad } = checkRecorded();
  if (ok.length === 0) {
    console.log("demo:reset: no recorded live reads in public/snapshots/. Run npm run proof to record them.");
  } else {
    console.log(
      `demo:reset: recorded live reads: ${ok.map((r) => `SN ${r.netuid} (block #${r.block.toLocaleString("en-US")})`).join(", ")}`
    );
  }
  if (bad.length > 0) {
    console.log(`demo:reset: these files failed snapshotSchema and the workbench will ignore them: ${bad.join(", ")}`);
  }

  console.log("demo:reset: chain: nothing to reset, Ponderis only reads finney.");
  console.log("demo:reset: browser step: open /activity and press \"Clear this browser's runs\".");
  if (bad.length > 0) process.exitCode = 1;
}

main();
