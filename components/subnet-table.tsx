"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { pct } from "@/lib/summary";
import type { SubnetListItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export type SubnetRow = SubnetListItem;

const filters = [
  { id: "all", label: "All", test: (_r: SubnetRow) => true },
  { id: "cheap", label: "Takeover under 40%", test: (r: SubnetRow) => r.price.coalition.length > 0 && r.price.shareOfTotal < 0.4 },
  { id: "idle", label: "Idle validators", test: (r: SubnetRow) => r.idleValidators > 0 },
  { id: "cr", label: "Commit-reveal on", test: (r: SubnetRow) => r.commitReveal },
] as const;

type FilterId = (typeof filters)[number]["id"];

/** Searchable, filterable list of bench subnets plus a jump-to-any-netuid field for live reads. */
export function SubnetTable({ rows }: { rows: SubnetRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterId>("all");
  const [jump, setJump] = useState("");

  const visible = useMemo(() => {
    const f = filters.find((x) => x.id === filter) ?? filters[0];
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) => f.test(r) && (!q || String(r.netuid) === q.replace(/^sn\s*/, "") || r.label.toLowerCase().includes(q))
    );
  }, [rows, query, filter]);

  // A search that is a plain netuid ("64" or "sn 64") becomes the empty state's live-read CTA.
  const typedRaw = query.trim().toLowerCase().replace(/^sn\s*/, "");
  const typedNum = /^\d+$/.test(typedRaw) ? Number(typedRaw) : NaN;
  const typedNetuid =
    Number.isInteger(typedNum) && typedNum > 0 && typedNum < 4096 && !rows.some((r) => r.netuid === typedNum) ? typedNum : null;

  const jumpTo = Number(jump);
  const jumpValid = Number.isInteger(jumpTo) && jumpTo > 0 && jumpTo < 4096;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter subnets">
          {filters.map((f) => (
            <Button
              key={f.id}
              size="sm"
              variant={filter === f.id ? "secondary" : "ghost"}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <Input
          aria-label="Search by netuid or workload"
          placeholder="Search: 13, scraping, inference"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="lg:max-w-xs"
        />
      </div>

      {visible.length === 0 ? (
        typedNetuid !== null ? (
          <EmptyState
            title={`SN ${typedNetuid} is not on the bench`}
            body="Nothing on the bench matches. Every bench subnet is a bundled sample; any netuid can be read straight from finney."
            href={`/subnets/${typedNetuid}?live=1`}
            cta={`Read SN ${typedNetuid} from finney`}
          />
        ) : (
          <EmptyState
            title="Nothing on the bench matches"
            body="Clear the search and the filter, or type a netuid in the field below to read it straight from finney."
            href="/subnets"
            cta="Clear the search"
            onAction={() => {
              setQuery("");
              setFilter("all");
            }}
          />
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gold/30 text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Subnet</th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Validators</th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">kappa / bonds penalty</th>
                <th scope="col" className="px-4 py-3 font-medium">Takeover price</th>
                <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Engine vs chain</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.netuid} className="border-b border-border last:border-0 hover:bg-secondary/60">
                  <td className="px-4 py-3">
                    <Link href={`/subnets/${r.netuid}`} className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="font-display text-xl group-hover:text-gold">SN {r.netuid}</span>{" "}
                      <span className="text-muted-foreground">{r.label}</span>
                    </Link>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {r.idleValidators > 0 ? <Badge variant="warn">{r.idleValidators} idle</Badge> : null}
                      {r.commitReveal ? <Badge variant="secondary">commit-reveal</Badge> : null}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 tabular-nums md:table-cell">
                    {r.validators} <span className="text-muted-foreground">/ {r.miners} miners</span>
                  </td>
                  <td className="hidden px-4 py-3 tabular-nums md:table-cell">
                    {r.kappa.toFixed(2)} / {r.bondsPenalty.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    {r.price.coalition.length > 0 ? (
                      <span className={cn("tabular-nums", r.price.shareOfTotal < 0.4 && "text-primary")}>
                        {pct(r.price.shareOfTotal)}{" "}
                        <span className="text-muted-foreground">({r.price.coalition.length} validators)</span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">not reachable</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 tabular-nums lg:table-cell">
                    rho {r.spearman.toFixed(3)} <span className="text-muted-foreground">L1 {r.l1.toFixed(4)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (jumpValid) router.push(`/subnets/${jumpTo}?live=1`);
          }}
        >
          <div className="flex-1 space-y-1.5">
            <label htmlFor="jump-netuid" className="text-sm font-medium">
              Read any subnet from finney
            </label>
            <Input
              id="jump-netuid"
              inputMode="numeric"
              placeholder="netuid, for example 64"
              value={jump}
              onChange={(e) => setJump(e.target.value.replace(/[^0-9]/g, ""))}
            />
          </div>
          <Button type="submit" variant="secondary" disabled={!jumpValid}>
            Open workbench
          </Button>
        </form>
      </Card>
    </div>
  );
}
