"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { clearPonderisStorage, listSavedRuns } from "@/lib/store";
import { blockLabel, pct } from "@/lib/summary";
import type { SavedRun } from "@/lib/types";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function runHref(r: SavedRun): string {
  const q = new URLSearchParams({
    k: r.kappa.toFixed(2),
    bp: r.bondsPenalty.toFixed(2),
    top: String(r.topN),
    target: String(r.target),
  });
  if (r.source !== "sample") q.set("live", "1");
  return `/subnets/${r.netuid}?${q.toString()}`;
}

function sourceBadge(r: SavedRun) {
  switch (r.source) {
    case "live":
      return <Badge variant="ok">Live read, block {blockLabel(r.block)}</Badge>;
    case "recorded":
      return <Badge variant="ok">Recorded live read</Badge>;
    case "sample":
      return <Badge variant="outline">Bundled sample</Badge>;
  }
}

/** Runs saved with the workbench Share button in this browser, newest first. */
export function SavedRuns() {
  // Storage only exists in the browser, so the list loads after mount.
  const [runs, setRuns] = useState<SavedRun[] | null>(null);

  useEffect(() => {
    setRuns(listSavedRuns());
  }, []);

  if (runs === null) return null;

  return (
    <section aria-labelledby="saved-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="saved-heading" className="text-3xl">
          Saved in this browser
        </h2>
        {runs.length > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              clearPonderisStorage();
              setRuns([]);
            }}
          >
            Clear this browser&apos;s runs
          </Button>
        ) : null}
      </div>

      {runs.length === 0 ? (
        <EmptyState
          title="Nothing saved in this browser yet"
          body="Share link on a subnet workbench saves the run here. Runs stay in this browser only; no server keeps them."
          href="/subnets"
          cta="Open the subnet list"
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {runs.map((r) => (
            <li key={r.key}>
              <Card>
                <CardContent className="space-y-2 pt-5 text-sm">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <time dateTime={r.savedAt}>{when(r.savedAt)}</time>
                    <span>block {blockLabel(r.block)}</span>
                  </div>
                  <Link href={runHref(r)} className="font-display text-2xl hover:text-gold">
                    SN {r.netuid}, UID {r.target}
                  </Link>
                  <p className="leading-relaxed text-muted-foreground">
                    {r.coalitionSize > 0
                      ? `${r.coalitionSize} validator${r.coalitionSize === 1 ? "" : "s"} holding ${pct(r.shareOfTotal)} of stake lift UID ${r.target} to rank ${r.newRank}.`
                      : r.newRank <= r.topN
                        ? `UID ${r.target} was already inside the top ${r.topN}.`
                        : `No coalition lifted UID ${r.target} into the top ${r.topN}.`}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {sourceBadge(r)}
                    <Badge variant="secondary">kappa {r.kappa.toFixed(2)}</Badge>
                    <Badge variant="secondary">bonds penalty {r.bondsPenalty.toFixed(2)}</Badge>
                    <Badge variant="outline">top {r.topN}</Badge>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
