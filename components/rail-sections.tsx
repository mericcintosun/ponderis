"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "welcome", label: "Welcome" },
  { id: "bench", label: "Bench" },
  { id: "runs", label: "Latest runs" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

/**
 * Section-scroll awareness for the overview. The anchors are plain links in server HTML;
 * an IntersectionObserver only adds aria-current="location" to the section in view.
 * Shown from md up; the mobile bottom bar stays the three route links.
 */
export function RailSections() {
  const [current, setCurrent] = useState<SectionId | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.set(e.target.id, e.intersectionRatio);
          else visible.delete(e.target.id);
        }
        // The first section (in page order) that crosses the reading band wins.
        const first = SECTIONS.find((s) => visible.has(s.id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.01] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <ul aria-label="On this page" className="hidden space-y-0.5 pl-3 md:block">
      {SECTIONS.map((s) => (
        <li key={s.id}>
          <a
            href={`#${s.id}`}
            aria-current={current === s.id ? "location" : undefined}
            className={cn(
              "flex min-h-9 items-center border-l-2 px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              current === s.id
                ? "border-gold text-foreground"
                : "border-border text-muted-foreground hover:border-gold/60 hover:text-foreground"
            )}
          >
            {s.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
