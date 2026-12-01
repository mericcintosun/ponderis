"use client";

import { useEffect, useState } from "react";
import { animated, useSpring } from "@react-spring/web";
import { pct } from "@/lib/summary";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

const clamp = (v: number) => Math.min(Math.max(v, 0), 100);

/**
 * Signature interaction 2 (K4 spring): the takeover price as a bar that overshoots and
 * settles each time the engine returns a new price. The fill is the coalition's share of all
 * validator stake; the gold tick marks kappa, the share of active stake that has to agree.
 * The spring starts at the current value on mount, so the first paint already shows the
 * real width, never an empty bar. With reduced motion the bar jumps straight to the value.
 */
export function PriceGauge({ share, coalitionSize, kappa }: { share: number; coalitionSize: number; kappa: number }) {
  const reduced = usePrefersReducedMotion();
  const value = clamp(share * 100);
  const { fill } = useSpring({
    fill: value,
    config: { tension: 210, friction: 14 },
    immediate: reduced,
  });
  const rounded = Math.round(value * 10) / 10;

  return (
    <div className="space-y-2 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="font-display text-4xl leading-none text-primary tabular-nums">{pct(share)}</span>
        <span className="text-xs text-muted-foreground">
          {coalitionSize} validator{coalitionSize === 1 ? "" : "s"}, share of all validator stake
        </span>
      </div>
      <div
        role="meter"
        aria-label="Takeover price, share of validator stake"
        aria-valuenow={rounded}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${pct(share)} of validator stake, ${coalitionSize} validator${coalitionSize === 1 ? "" : "s"}`}
        className="relative h-3 w-full rounded-md bg-secondary"
      >
        <animated.div
          className="h-full rounded-md bg-primary"
          style={{ width: fill.to((v) => `${clamp(v)}%`) }}
        />
        <span
          aria-hidden="true"
          className="absolute -top-1 -bottom-1 w-px bg-gold"
          style={{ left: `${clamp(kappa * 100)}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Gold tick: kappa {kappa.toFixed(2)}, the share of active stake that has to agree before a weight counts.
      </p>
    </div>
  );
}
