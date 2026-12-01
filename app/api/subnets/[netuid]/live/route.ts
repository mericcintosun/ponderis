import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapter";
import { HINTS, type ErrorCode } from "@/lib/errors";
import { netuidParamSchema } from "@/lib/schemas";
import type { ApiResult, Snapshot } from "@/lib/types";

// @polkadot/api needs Node (websockets, wasm crypto), so this route never runs on edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Keep in step with LIVE_ROUTE_MAX_SECONDS in lib/config.ts. Next reads this export
// statically, so it has to be a literal here.
export const maxDuration = 60;

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  not_found: 404,
  not_configured: 503,
  upstream_timeout: 504,
  upstream_error: 502,
  parse_failure: 502,
};

/** Live snapshot JSON read by the server from finney. Any tool can curl it. */
export async function GET(_req: Request, { params }: { params: Promise<{ netuid: string }> }) {
  const { netuid: raw } = await params;
  const parsed = netuidParamSchema.safeParse(raw);
  if (!parsed.success) {
    const bad: ApiResult<Snapshot> = { ok: false, error: "invalid_input", hint: HINTS.invalid_input };
    return NextResponse.json(bad, { status: 400 });
  }

  const live = await getAdapter().readLive(parsed.data);
  if (!live.ok) {
    const fail: ApiResult<Snapshot> = { ok: false, error: live.error, hint: live.hint };
    return NextResponse.json(fail, { status: STATUS[live.error] ?? 502, headers: { "Cache-Control": "no-store" } });
  }

  // A repeat demo click within 12 s is served by the CDN; up to 60 s more it gets the
  // stale copy while the CDN refreshes. The snapshot carries its block, so the UI never
  // shows a cached read as newer than it is. Failures are never cached.
  const body: ApiResult<Snapshot> = { ok: true, data: live.snapshot, source: "live", block: live.snapshot.block };
  return NextResponse.json(body, {
    status: 200,
    headers: { "Cache-Control": "public, s-maxage=12, stale-while-revalidate=60" },
  });
}
