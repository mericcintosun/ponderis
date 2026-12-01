import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { SavedRuns } from "@/components/saved-runs";
import { SceneSlot } from "@/components/scene-slot";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getAdapter } from "@/lib/adapter";
import { blockLabel, pct } from "@/lib/summary";

export const metadata: Metadata = { title: "Activity" };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default async function ActivityPage() {
  const entries = (await getAdapter().listRuns()).map(({ run, summary }) => ({ r: run, s: summary }));

  return (
    <div className="space-y-8">
      <header className="ponderis-rise grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-3">
          <h1 className="text-4xl md:text-5xl">Activity</h1>
          <p className="max-w-[68ch] leading-relaxed text-muted-foreground">
            Runs you saved with Share link sit at the top and stay in this browser only. Below them, the seeded runs
            are recomputed by the engine on this page load from each run&apos;s scenario, so a changed engine shows up
            here as a changed price. Open a run to replay it with the same sliders.
          </p>
        </div>
        <SceneSlot n={3}
          alt="An open field notebook of pressed leaves on a potting bench, each leaf annotated with a block number and a gold ruled line"
          width={640}
          height={480}
          className="hidden rounded-md border border-border md:block"
        />
      </header>

      <SavedRuns />

      <h2 id="seeded-heading" className="text-3xl">
        Seeded runs
      </h2>
      {entries.length === 0 ? (
        <EmptyState
          title="No seeded runs"
          body="Price a collusion and share it to start the log."
          href="/subnets"
          cta="Open the subnet list"
        />
      ) : (
        <ol className="ponderis-rise-group relative space-y-4 border-l border-gold/40 pl-6">
          {entries.map(({ r, s }) => (
            <li key={r.id} className="relative">
              <span aria-hidden="true" className="absolute -left-[1.84rem] top-5 h-2.5 w-2.5 rounded-md border border-gold bg-background" />
              <Card>
                <CardContent className="grid gap-3 pt-5 text-sm md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <time dateTime={r.at}>{when(r.at)}</time>
                      <span>{r.by}</span>
                      <span>block {blockLabel(s.block)}</span>
                    </div>
                    <Link
                      href={`/subnets/${r.netuid}?k=${r.kappa}&bp=${r.bondsPenalty}&top=${r.topN}&target=${s.target}`}
                      className="font-display text-2xl hover:text-gold"
                    >
                      SN {r.netuid} {s.label}
                    </Link>
                    <p className="max-w-[68ch] leading-relaxed text-muted-foreground">
                      {s.price.coalition.length > 0
                        ? `${s.price.coalition.length} validators holding ${pct(s.price.shareOfTotal)} of stake lift UID ${s.target} ${s.price.baseIncentive > 0 ? `from rank ${s.price.baseRank}` : "from zero incentive"} to rank ${s.price.newRank}.`
                        : `No coalition lifts UID ${s.target} into the top ${r.topN}.`}{" "}
                      {r.note}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 md:justify-end">
                    <Badge variant={s.source === "live" ? "ok" : "outline"}>
                      {s.source === "live" ? "Live read" : "Bundled sample"}
                    </Badge>
                    <Badge variant="secondary">kappa {r.kappa.toFixed(2)}</Badge>
                    <Badge variant="secondary">bonds penalty {r.bondsPenalty.toFixed(2)}</Badge>
                    <Badge variant="outline">top {r.topN}</Badge>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}

      <SceneSlot n={6}
        alt="The glasshouse door at dusk, half open onto the warm light, with a brass balance resting level on the step"
        width={1200}
        height={360}
        className="ponderis-rise rounded-md border border-border"
      />
    </div>
  );
}
