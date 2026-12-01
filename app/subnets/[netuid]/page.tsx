import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollusionWorkbench, type WorkbenchInitial } from "@/components/collusion-workbench";
import { findSubnet, subnets } from "@/lib/data";

type Params = Promise<{ netuid: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export function generateStaticParams() {
  return subnets.map((s) => ({ netuid: String(s.netuid) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { netuid } = await params;
  const seed = findSubnet(Number(netuid));
  return { title: `SN ${netuid}${seed ? ` ${seed.workload}` : ""} workbench` };
}

const num = (v: string | string[] | undefined, min: number, max: number) => {
  const x = Number(Array.isArray(v) ? v[0] : v);
  return v !== undefined && Number.isFinite(x) && x >= min && x <= max ? x : undefined;
};

export default async function SubnetPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { netuid: raw } = await params;
  const sp = await searchParams;
  const netuid = Number(raw);
  if (!Number.isInteger(netuid) || netuid < 0 || netuid > 4095) notFound();

  const initial: WorkbenchInitial = {
    kappa: num(sp.k, 0.3, 0.8),
    bondsPenalty: num(sp.bp, 0, 1),
    topN: num(sp.top, 1, 20),
    target: num(sp.target, 0, 4095),
    live: sp.live === "1",
  };

  return (
    <div className="ponderis-rise space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/subnets" className="underline decoration-gold/40 underline-offset-4 hover:text-gold">
          Subnets
        </Link>{" "}
        / SN {netuid}
      </nav>
      <CollusionWorkbench key={netuid} netuid={netuid} initial={initial} />
    </div>
  );
}
