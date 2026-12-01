import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapter";
import { HINTS } from "@/lib/errors";
import { netuidParamSchema } from "@/lib/schemas";
import type { ApiResult, Snapshot } from "@/lib/types";

export async function GET(_req: Request, { params }: { params: Promise<{ netuid: string }> }) {
  const { netuid: raw } = await params;
  const parsed = netuidParamSchema.safeParse(raw);
  if (!parsed.success) {
    const bad: ApiResult<Snapshot> = { ok: false, error: "invalid_input", hint: HINTS.invalid_input };
    return NextResponse.json(bad, { status: 400 });
  }
  const netuid = parsed.data;

  const snap = await getAdapter().getSnapshot(netuid);
  if (!snap) {
    const missing: ApiResult<Snapshot> = {
      ok: false,
      error: "not_found",
      hint: `No bundled sample for SN ${netuid}. Read it live with /api/subnets/${netuid}/live or from the workbench.`,
    };
    return NextResponse.json(missing, { status: 404 });
  }

  const body: ApiResult<Snapshot> = { ok: true, data: snap, source: snap.source, block: snap.block };
  return NextResponse.json(body, { status: 200 });
}
