import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { LeafRule } from "@/components/leaf-rule";
import { SceneSlot } from "@/components/scene-slot";
import { SubnetDeck } from "@/components/subnet-deck";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAdapter } from "@/lib/adapter";
import { DEMO_NETUID, DEMO_PATH } from "@/lib/config";
import { blockLabel, pct } from "@/lib/summary";

const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

export default async function Overview() {
  const adapter = getAdapter();
  const [summaries, runEntries] = await Promise.all([adapter.listSubnets(), adapter.listRuns()]);
  const priced = summaries.filter((s) => s.price.coalition.length > 0);
  const cheapest =
    priced.length > 0 ? priced.reduce((a, b) => (b.price.shareOfTotal < a.price.shareOfTotal ? b : a)) : null;
  const deck = [...summaries].sort((a, b) => a.price.shareOfTotal - b.price.shareOfTotal);
  const recent = runEntries.slice(0, 3);

  return (
    <div className="space-y-12">
      <section className="ponderis-rise-group grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Welcome back to the bench</p>
          <h1 className="text-4xl leading-[1.08] md:text-6xl">
            {words[summaries.length] ?? summaries.length} subnets are on the bench.{" "}
            {cheapest ? (
              <span className="text-muted-foreground">
                The cheapest takeover, on SN {cheapest.netuid}, costs {pct(cheapest.price.shareOfTotal)} of validator stake.
              </span>
            ) : null}
          </h1>
          <p className="max-w-[68ch] text-base leading-relaxed text-muted-foreground">
            Ponderis replays Yuma Consensus on a subnet&apos;s weights in this tab, checks the result against the
            chain&apos;s own incentive vector, then searches for the smallest validator coalition that can push one
            miner into the top ranks. Throw the cards to walk the bench.
          </p>
          <p className="max-w-[68ch] text-base leading-relaxed text-muted-foreground">
            Built for subnet owners weighing a hyperparameter vote, teams designing a new subnet, and validator operators.
          </p>
          <Button asChild variant="link" className="text-base">
            <Link href={DEMO_PATH}>Open the SN {DEMO_NETUID} takeover on live data</Link>
          </Button>
        </div>
        <SceneSlot
          n={1}
          alt="Night glasshouse bench: three lanterns of different sizes lean over one small seedling and tip a brass balance toward it"
          width={960}
          height={720}
          className="rounded-lg border border-border"
        />
      </section>

      <section aria-labelledby="deck-heading" className="ponderis-rise space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="deck-heading" className="text-3xl">
            Bench, cheapest takeover first
          </h2>
          <p className="text-sm text-muted-foreground">Default target: the weakest earning miner. Goal: top 5.</p>
        </div>
        <SubnetDeck items={deck} />
      </section>

      <LeafRule />

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="recent-heading" className="text-3xl">
            Latest runs
          </h2>
          <Link href="/activity" className="text-sm text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold">
            Full history
          </Link>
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
                      : "No coalition reached the target rank."}{" "}
                    {r.note}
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
