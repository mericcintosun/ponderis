import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapter";
import type { ApiResult, SubnetListItem } from "@/lib/types";

export async function GET() {
  const data = await getAdapter().listSubnets();
  const live = data.some((s) => s.source === "live");
  const body: ApiResult<SubnetListItem[]> = {
    ok: true,
    data,
    source: live ? "live" : "sample",
    block: data.length > 0 ? Math.max(...data.map((s) => s.block)) : null,
  };
  return NextResponse.json(body, { status: 200 });
}
