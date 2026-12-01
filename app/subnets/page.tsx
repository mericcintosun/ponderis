import type { Metadata } from "next";
import { SceneSlot } from "@/components/scene-slot";
import { SubnetTable } from "@/components/subnet-table";
import { getAdapter } from "@/lib/adapter";

export const metadata: Metadata = { title: "Subnets" };

export default async function SubnetsPage() {
  const rows = await getAdapter().listSubnets();
  return (
    <div className="space-y-8">
      <header className="ponderis-rise grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-3">
          <h1 className="text-4xl md:text-5xl">Subnets on the bench</h1>
          <p className="max-w-[68ch] leading-relaxed text-muted-foreground">
            {rows.length} bundled sample snapshots, each expanded into a full metagraph and priced by the engine on this
            page load. Takeover price is the stake share of the smallest coalition that lifts the weakest earning miner
            into the top 5. Any other netuid can be read live from finney at the bottom.
          </p>
        </div>
        <SceneSlot
          n={2}
          alt="A row of terracotta pots on a glasshouse shelf, each with a small brass tag, one pot tilted by a coral thread"
          width={640}
          height={480}
          className="hidden rounded-lg border border-border md:block"
        />
      </header>
      <SubnetTable rows={rows} />
    </div>
  );
}
