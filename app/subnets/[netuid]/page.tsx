import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollusionWorkbench, type WorkbenchInitial } from "@/components/collusion-workbench";
import { adapterMode, getAdapter } from "@/lib/adapter";
import { scenarioQuerySchema, type ScenarioQuery } from "@/lib/schemas";

type Params = Promise<{ netuid: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export async function generateStaticParams() {
  const list = await getAdapter().listSubnets();
  return list.map((s) => ({ netuid: String(s.netuid) }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { netuid } = await params;
  const n = Number(netuid);
  const snap = Number.isInteger(n) ? await getAdapter().getSnapshot(n) : null;
  return { title: `SN ${netuid}${snap ? ` ${snap.label}` : ""} workbench` };
}

export default async function SubnetPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const { netuid: raw } = await params;
  const sp = await searchParams;
  const netuid = Number(raw);
  if (!Number.isInteger(netuid) || netuid < 0 || netuid > 4095) notFound();

  // Every field is bounded in lib/schemas.ts; a bad value becomes undefined (the default).
  const parsed = scenarioQuerySchema.safeParse(sp);
  const q: ScenarioQuery = parsed.success
    ? parsed.data
    : { k: undefined, bp: undefined, top: undefined, target: undefined, live: undefined };
  const initial: WorkbenchInitial = {
    kappa: q.k,
    bondsPenalty: q.bp,
    topN: q.top,
    target: q.target,
    live: q.live === "1",
  };

  const initialSnapshot = await getAdapter().getSnapshot(netuid);

  return (
    <div className="ponderis-rise space-y-4">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/subnets" className="underline decoration-gold/40 underline-offset-4 hover:text-gold">
          Subnets
        </Link>{" "}
        / SN {netuid}
      </nav>
      <CollusionWorkbench
        key={netuid}
        netuid={netuid}
        initial={initial}
        initialSnapshot={initialSnapshot}
        mode={adapterMode()}
      />
    </div>
  );
}
