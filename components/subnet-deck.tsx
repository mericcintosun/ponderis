"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { animated, to, useSpring } from "@react-spring/web";
import { useDrag } from "@use-gesture/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { blockLabel, pct, type SubnetSummary } from "@/lib/summary";

const THROW_DISTANCE = 110;
const THROW_VELOCITY = 0.55;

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

/**
 * Signature interaction 1 (K4 spring): a throwable deck of the bench's subnets.
 * Drag the top card and throw it left or right; release velocity feeds the spring.
 * The card on top drives the reading on the right, computed by the Yuma engine.
 * Buttons and arrow keys do the same thing without a pointer.
 */
export function SubnetDeck({ items }: { items: SubnetSummary[] }) {
  const [index, setIndex] = useState(0);
  const reduced = usePrefersReducedMotion();
  const busy = useRef(false);
  const [{ x, rot }, api] = useSpring(() => ({ x: 0, rot: 0 }));

  const count = items.length;
  const current = items[index];

  const advance = useCallback(
    (dir: 1 | -1, velocity = 0) => {
      if (busy.current || count === 0) return;
      busy.current = true;
      const next = () => {
        setIndex((i) => (i + (dir === 1 ? 1 : -1) + count) % count);
        api.set({ x: 0, rot: 0 });
        busy.current = false;
      };
      if (reduced) return next();
      api.start({
        x: dir * 720,
        rot: dir * 22,
        immediate: false,
        config: { tension: 210, friction: 26, velocity: dir * Math.max(velocity, 0.4) * 4 },
        onRest: next,
      });
    },
    [api, count, reduced]
  );

  const bind = useDrag(
    ({ down, movement: [mx], velocity: [vx], direction: [dx] }) => {
      if (busy.current) return;
      const thrown = Math.abs(mx) > THROW_DISTANCE || (vx > THROW_VELOCITY && Math.abs(mx) > 24);
      if (!down && thrown) {
        advance((dx < 0 || (dx === 0 && mx < 0) ? -1 : 1) as 1 | -1, vx);
        return;
      }
      api.start({
        x: down ? mx : 0,
        rot: down ? mx / 16 : 0,
        immediate: down || reduced,
        config: { tension: 320, friction: 22 },
      });
    },
    { axis: "x", filterTaps: true, pointer: { touch: true } }
  );

  if (!current) {
    return (
      <Card className="p-6 text-sm text-muted-foreground">
        No subnets on the bench yet. Open the Subnets list and load one from finney.
      </Card>
    );
  }

  const p = current.price;
  const behind = [1, 2].map((k) => items[(index + k) % count]).filter((s) => s && s !== current);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div>
        <div
          className="relative h-80 select-none"
          role="group"
          aria-roledescription="card deck"
          aria-label={`Subnet deck, ${index + 1} of ${count}`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") advance(1);
            if (e.key === "ArrowLeft") advance(-1);
          }}
        >
          {behind
            .slice()
            .reverse()
            .map((s, k) => (
              <Card
                key={s.netuid}
                aria-hidden="true"
                className={k === behind.length - 1 ? "absolute inset-0 translate-y-2 scale-[0.97] opacity-70" : "absolute inset-0 translate-y-4 scale-[0.94] opacity-40"}
              >
                <CardHeader>
                  <span className="text-xs text-muted-foreground">SN {s.netuid}</span>
                </CardHeader>
              </Card>
            ))}
          <animated.div
            {...bind()}
            style={{
              transform: to([x, rot], (tx, r) => `translate3d(${tx}px,0,0) rotate(${r}deg)`),
              touchAction: "pan-y",
            }}
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
          >
            <Card className="flex h-full flex-col">
              <CardHeader>
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>SN {current.netuid}</span>
                  <Badge variant={current.source === "live" ? "ok" : "outline"}>
                    {current.source === "live" ? "Live read" : "Bundled sample"}
                  </Badge>
                </div>
                <CardTitle className="text-3xl">{current.label}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Block {blockLabel(current.block)}, {current.validators} validators, {current.miners} miners
                </p>
              </CardHeader>
              <CardContent className="mt-auto space-y-2 text-sm">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <dt className="text-muted-foreground">kappa</dt>
                  <dd className="text-right tabular-nums">{current.kappa.toFixed(2)}</dd>
                  <dt className="text-muted-foreground">bonds penalty</dt>
                  <dd className="text-right tabular-nums">{current.bondsPenalty.toFixed(2)}</dd>
                  <dt className="text-muted-foreground">idle validator stake</dt>
                  <dd className="text-right tabular-nums">{pct(current.idleStakeShare)}</dd>
                </dl>
              </CardContent>
              <CardFooter className="justify-between text-xs text-muted-foreground">
                <span>Drag or throw</span>
                <span className="tabular-nums">
                  {index + 1} / {count}
                </span>
              </CardFooter>
            </Card>
          </animated.div>
        </div>
        <div className="mt-6 flex items-center justify-between gap-2">
          <Button variant="outline" size="sm" onClick={() => advance(-1)} aria-label="Previous subnet">
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">Arrow keys work too</span>
          <Button variant="outline" size="sm" onClick={() => advance(1)} aria-label="Next subnet">
            Next
          </Button>
        </div>
      </div>

      <Card aria-live="polite" className="self-start">
        <CardHeader>
          <span className="text-xs uppercase tracking-[0.18em] text-gold">Collusion price, SN {current.netuid}</span>
          <h2 className="text-3xl leading-snug md:text-4xl">
            {p.feasible && p.coalition.length > 0 ? (
              <>
                {p.coalition.length} validator{p.coalition.length === 1 ? "" : "s"} holding{" "}
                <em className="text-primary">{pct(p.shareOfTotal)}</em> of stake can lift UID {p.targetUid}{" "}
                {p.baseIncentive > 0 ? `from rank ${p.baseRank}` : "from zero incentive"} to rank {p.newRank}.
              </>
            ) : p.feasible ? (
              <>UID {p.targetUid} already sits inside the top {p.topN}.</>
            ) : (
              <>No coalition of active validators lifts UID {p.targetUid} into the top {p.topN}.</>
            )}
          </h2>
        </CardHeader>
        <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          {p.coalition.length > 0 ? (
            <p className="max-w-[68ch]">
              That is {pct(p.shareOfActive)} of active stake, just over kappa {current.kappa.toFixed(2)}.{" "}
              {current.idleStakeShare > 0.01
                ? `Idle validators hold ${pct(current.idleStakeShare)} of stake and do not vote, which is why the price sits below kappa when measured against all stake. `
                : "Every permitted validator is active, so the price tracks kappa closely. "}
              The coalition only needs to divert {pct(p.divertedWeight)} of its weight to the target.
            </p>
          ) : null}
          <p>
            Engine against the chain vector: Spearman {current.spearman.toFixed(3)}, L1 error {current.l1.toFixed(4)}.
            {current.source === "sample" ? " Sample vectors are u16-rounded engine output; a live read scores against finney." : null}
          </p>
          <Link
            href={`/subnets/${current.netuid}`}
            className="inline-block text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Open the SN {current.netuid} workbench and move the sliders
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
