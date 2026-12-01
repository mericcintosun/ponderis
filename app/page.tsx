import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { LeafRule } from "@/components/leaf-rule";
import { SceneSlot } from "@/components/scene-slot";
import { SubnetDeck } from "@/components/subnet-deck";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAdapter } from "@/lib/adapter";
import { DEMO_PATH } from "@/lib/config";
import { snapshotSchema } from "@/lib/schemas";
import { blockLabel, pct, summarize } from "@/lib/summary";
import type { SubnetSummary } from "@/lib/types";
import recorded from "@/public/snapshots/sn27.json";

const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/**
 * The SN 27 live read recorded by `npm run proof`, priced at the demo scenario (kappa 0.50,
 * target UID 255, top 5). Computed once per server process. Null when the file does not
 * parse or no coalition reaches the goal, and then the overview falls back to the bench headline.
 */
let recordedDemo: SubnetSummary | null | undefined;
function recordedDemoSummary(): SubnetSummary | null {
  if (recordedDemo !== undefined) return recordedDemo;
  const parsed = snapshotSchema.safeParse(recorded);
  if (!parsed.success) {
    recordedDemo = null;
    return null;
  }
  try {
    const s = summarize(parsed.data, { target: 255, topN: 5, params: { kappa: 0.5 } });
    recordedDemo = s.price.coalition.length > 0 ? s : null;
  } catch {
    recordedDemo = null;
  }
  return recordedDemo;
}

export default async function Overview() {
  const adapter = getAdapter();
  const [summaries, runEntries] = await Promise.all([adapter.listSubnets(), adapter.listRuns()]);
  const priced = summaries.filter((s) => s.price.coalition.length > 0);
  const cheapest =
    priced.length > 0 ? priced.reduce((a, b) => (b.price.shareOfTotal < a.price.shareOfTotal ? b : a)) : null;
  const deck = [...summaries].sort((a, b) => a.price.shareOfTotal - b.price.shareOfTotal);
  const recent = runEntries.slice(0, 3);
  const demo = recordedDemoSummary();

  return (
    <div className="space-y-12">
      {/* Below lg: welcome, bench (the deck), then the scene. At lg the scene sits right of the welcome. */}
      <div className="grid gap-x-8 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section id="welcome" aria-label="Welcome" className="ponderis-rise-group scroll-mt-6 space-y-4 self-center">
          {demo ? (
            <>
              {/* First number on the page: the SN 27 live read recorded by `npm run proof`, not a fresh read. */}
              <div>
                <Badge variant="secondary">Recorded live read, block {blockLabel(demo.block)}</Badge>
              </div>
              <h1 className="text-4xl leading-[1.08] md:text-6xl">
                {demo.price.coalition.length} validator{demo.price.coalition.length === 1 ? "" : "s"} with{" "}
                <span className="text-primary">{pct(demo.price.shareOfTotal)}</span>{" "}
                <span className="italic">
                  of stake lift SN {demo.netuid} UID {demo.target} into rank {demo.price.newRank}.
                </span>
              </h1>
              <div>
                <Badge variant={demo.spearman >= 0.95 ? "ok" : "warn"}>
                  Spearman {demo.spearman.toFixed(3)} vs chain Incentive
                </Badge>
              </div>
              <div>
                {/* A link, not a filled button: the rail CTA stays the only primary action (IDENTITY L6). */}
                <Button asChild variant="link">
                  <Link href={DEMO_PATH}>Price a collusion on live SN 27</Link>
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                {words[summaries.length] ?? summaries.length} subnets on the bench, priced by the Yuma engine on this
                page load
              </p>
              <h1 className="text-4xl leading-[1.08] md:text-6xl">
                {cheapest ? (
                  <>
                    SN {cheapest.netuid} can be taken over with{" "}
                    <span className="text-primary">{pct(cheapest.price.shareOfTotal)}</span>{" "}
                    <span className="italic">of validator stake.</span>
                  </>
                ) : (
                  <>No bench subnet can be taken over at its current kappa.</>
                )}
              </h1>
              {cheapest ? (
                <div>
                  <Badge variant="secondary">
                    {cheapest.source === "live" ? "Live read" : "Bundled sample"}, block {blockLabel(cheapest.block)}
                  </Badge>
                </div>
              ) : null}
            </>
          )}
          <p className="max-w-[65ch] text-base leading-relaxed text-muted-foreground">
            Ponderis replays Yuma Consensus on each subnet and prices the smallest validator coalition that rigs its
            rankings, so throw the deck to compare.
          </p>
          {demo && cheapest ? (
            <p className="text-sm text-muted-foreground">
              Bench sample: SN {cheapest.netuid} can be taken over with {pct(cheapest.price.shareOfTotal)} of validator
              stake.{" "}
              <Badge variant="secondary">
                {cheapest.source === "live" ? "Live read" : "Bundled sample"}, block {blockLabel(cheapest.block)}
              </Badge>
            </p>
          ) : null}
        </section>

        <div className="order-last self-center lg:order-none lg:col-start-2 lg:row-start-1">
          <SceneSlot n={1}
            alt="Night glasshouse bench: three lanterns of different sizes lean over one small seedling and tip a brass balance toward it"
            width={960}
            height={720}
            className="rounded-md border border-border"
          />
        </div>

        <section id="bench" aria-labelledby="deck-heading" className="ponderis-rise scroll-mt-6 space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id="deck-heading" className="text-3xl">
              Bench, cheapest takeover first
            </h2>
            <p className="text-sm text-muted-foreground">Default target: the weakest earning miner. Goal: top 5.</p>
          </div>
          <SubnetDeck items={deck} />
        </section>
      </div>

      <LeafRule />

      <section id="runs" aria-labelledby="recent-heading" className="ponderis-rise scroll-mt-6 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="recent-heading" className="text-3xl">
            Latest runs
          </h2>
          <Button asChild variant="link" className="text-sm">
            <Link href="/activity">Full history</Link>
          </Button>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            title="No runs yet"
            body="Open a subnet, price a collusion and share it to start the log."
            href="/subnets"
            cta="Open the subnet list"
          />
        ) : null}
        <div className="grid gap-4 md:grid-cols-3">
          {recent.map(({ run: r, summary: s }) => {
            return (
              <Card key={r.id}>
                <CardContent className="space-y-3 pt-5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/subnets/${r.netuid}?k=${r.kappa}&bp=${r.bondsPenalty}&top=${r.topN}`}
                      className="font-display text-xl hover:text-gold"
                    >
                      SN {r.netuid} at kappa {r.kappa.toFixed(2)}
                    </Link>
                    <Badge variant="secondary">top {r.topN}</Badge>
                  </div>
                  <p className="leading-relaxed text-muted-foreground">
                    {s.price.coalition.length > 0
                      ? `${s.price.coalition.length} validators, ${pct(s.price.shareOfTotal)} of stake, UID ${s.target} to rank ${s.price.newRank}.`
                      : "No coalition reached the target rank."}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.by}, block {blockLabel(s.block)}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
