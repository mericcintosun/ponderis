import type { Metadata } from "next";
import Link from "next/link";
import { SceneSlot } from "@/components/scene-slot";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { findSubnet, runs, sampleSnapshot } from "@/lib/data";
import { blockLabel, pct, summarize } from "@/lib/summary";

export const metadata: Metadata = { title: "Activity" };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export default function ActivityPage() {
  const entries = runs.flatMap((r) => {
    const seed = findSubnet(r.netuid);
    if (!seed) return [];
    const s = summarize(sampleSnapshot(seed), {
      target: r.target,
      topN: r.topN,
      params: { kappa: r.kappa, bondsPenalty: r.bondsPenalty },
    });
    return [{ r, s }];
  });

  return (
    <div className="space-y-8">
      <header className="ponderis-rise grid items-end gap-6 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-3">
          <h1 className="text-4xl md:text-5xl">Activity</h1>
          <p className="max-w-[68ch] leading-relaxed text-muted-foreground">
            Every saved run, newest first. Each result below is recomputed by the engine on this page load from the
            run&apos;s scenario, so a changed engine shows up here as a changed price. Open a run to replay it with the
            same sliders.
          </p>
        </div>
        <SceneSlot
          n={3}
          alt="An open field notebook of pressed leaves on a potting bench, each leaf annotated with a block number and a gold ruled line"
          width={640}
          height={480}
          className="hidden rounded-lg border border-border md:block"
        />
      </header>

      {entries.length === 0 ? (
        <Card className="p-6 text-sm text-muted-foreground">No runs saved yet. Price a collusion and share it to start the log.</Card>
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
                        ? `${s.price.coalition.length} validators holding ${pct(s.price.shareOfTotal)} of stake lift UID ${s.target} from rank ${s.price.baseRank} to ${s.price.newRank}.`
                        : `No coalition lifts UID ${s.target} into the top ${r.topN}.`}{" "}
                      {r.note}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 md:justify-end">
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
    </div>
  );
}
