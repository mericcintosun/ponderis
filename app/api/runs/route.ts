import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapter";
import type { ApiResult, RunEntry } from "@/lib/types";

export async function GET() {
  const data = await getAdapter().listRuns();
  const body: ApiResult<RunEntry[]> = {
    ok: true,
    data,
    source: data.some((e) => e.summary.source === "live") ? "live" : "sample",
    block: data.length > 0 ? Math.max(...data.map((e) => e.summary.block)) : null,
  };
  return NextResponse.json(body, { status: 200 });
}
