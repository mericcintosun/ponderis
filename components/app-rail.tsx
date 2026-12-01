"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { LeafRule } from "@/components/leaf-rule";
import { Button } from "@/components/ui/button";
import { DEMO_PATH } from "@/lib/config";
import { cn } from "@/lib/utils";

const sections = [
  { href: "/", label: "Overview", match: (p: string) => p === "/" },
  { href: "/subnets", label: "Subnets", match: (p: string) => p.startsWith("/subnets") },
  { href: "/activity", label: "Activity", match: (p: string) => p.startsWith("/activity") },
];

/**
 * The persistent shell rail: mark, three sections, the one primary action.
 * Desktop: fixed left column. Mobile: a sticky top bar (mark + action) and a bottom nav bar.
 */
export function AppRail() {
  const pathname = usePathname() ?? "/";
  return (
    <aside className="sticky top-0 z-30 md:fixed md:inset-y-0 md:left-0 md:w-64 md:border-r md:border-border md:bg-card">
      <div className="flex items-center justify-between gap-4 border-b border-border bg-background px-4 py-3 md:static md:h-full md:flex-col md:items-stretch md:justify-start md:border-b-0 md:bg-transparent md:px-5 md:py-7">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <BrandMark size={28} />
          <span className="font-display text-2xl leading-none">Ponderis</span>
        </Link>

        <LeafRule className="hidden md:block md:mt-5" />

        <nav
          aria-label="Sections"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-background px-2 py-2 md:static md:mt-4 md:flex-col md:justify-start md:gap-1 md:border-t-0 md:bg-transparent md:p-0"
        >
          {sections.map((s) => {
            const active = s.match(pathname);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-secondary text-foreground md:border-l-2 md:border-gold"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                {s.label}
              </Link>
            );
          })}
        </nav>

        <div className="md:mt-auto md:space-y-3">
          <p className="hidden text-xs leading-relaxed text-muted-foreground md:block">
            Public finney RPC, no key, no install. Engine runs in this tab.
          </p>
          <Button asChild size="sm" className="md:h-10 md:w-full md:text-sm">
            <Link href={DEMO_PATH}>Price a collusion</Link>
          </Button>
        </div>
      </div>
    </aside>
  );
}
