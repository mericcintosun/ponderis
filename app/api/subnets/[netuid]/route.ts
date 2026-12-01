import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapter";
import type { ApiResult, Snapshot } from "@/lib/types";

export async function GET(_req: Request, { params }: { params: Promise<{ netuid: string }> }) {
  const { netuid: raw } = await params;
  const netuid = Number(raw);
  if (!Number.isInteger(netuid) || netuid < 0 || netuid > 4095) {
    const bad: ApiResult<Snapshot> = { ok: false, error: `"${raw}" is not a netuid. Use an integer from 0 to 4095.` };
    return NextResponse.json(bad, { status: 400 });
  }

  const snap = await getAdapter().getSnapshot(netuid);
  if (!snap) {
    const missing: ApiResult<Snapshot> = {
      ok: false,
      error: `No bundled sample for SN ${netuid}. Read it live from the workbench.`,
    };
    return NextResponse.json(missing, { status: 404 });
  }

  const body: ApiResult<Snapshot> = { ok: true, data: snap, source: snap.source, block: snap.block };
  return NextResponse.json(body, { status: 200 });
}
