"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { animated, to, useSpring } from "@react-spring/web";
import { useGesture } from "@use-gesture/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_SHIFT_PX = 8;
const MAX_TILT_DEG = 3;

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

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/**
 * Signature interaction 3 (K4 spring): the rail's one primary action leans toward the pointer.
 * While the pointer is inside the 24 px padded wrapper the button moves up to 8 px toward it and
 * tilts up to 3deg; on leave it springs back (tension 320, friction 18), overshooting once.
 *
 * Seed binding: `strength` scales the pull. The rail passes strength = 1 - share, where share is
 * the cheapest takeover on the bench (lowest price.shareOfTotal), clamped to 0.3..1. A cheaper
 * takeover pulls harder, so the button leans in more when the bench is easier to rig.
 *
 * Server HTML renders the button at rest (transform zero). Touch pointers, keyboard focus and
 * prefers-reduced-motion apply no transform; the button stays a normal Link with its focus ring.
 */
export function MagneticCta({
  href,
  label,
  strength,
  className,
}: {
  href: string;
  label: string;
  strength: number;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const pull = clamp(strength, 0.3, 1);
  const [{ x, y, rot }, api] = useSpring(() => ({
    x: 0,
    y: 0,
    rot: 0,
    config: { tension: 320, friction: 18 },
  }));

  const rest = () => api.start({ x: 0, y: 0, rot: 0 });

  const bind = useGesture({
    onMove: ({ xy: [px, py], event }) => {
      const el = wrap.current;
      if (reduced || !el) return;
      if ("pointerType" in event && event.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const nx = clamp((px - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
      const ny = clamp((py - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
      api.start({ x: nx * MAX_SHIFT_PX * pull, y: ny * MAX_SHIFT_PX * pull, rot: nx * MAX_TILT_DEG * pull });
    },
    onHover: ({ hovering }) => {
      if (!hovering) rest();
    },
  });

  return (
    <div
      ref={wrap}
      {...bind()}
      onFocusCapture={() => api.set({ x: 0, y: 0, rot: 0 })}
      className={cn("md:-m-6 md:p-6", className)}
      style={{ touchAction: "manipulation" }}
    >
      <animated.div
        style={{
          transform: to([x, y, rot], (tx, ty, r) => `translate3d(${tx}px,${ty}px,0) rotate(${r}deg)`),
        }}
      >
        <Button asChild size="sm" className="md:h-10 md:w-full md:text-sm">
          <Link href={href}>{label}</Link>
        </Button>
      </animated.div>
    </div>
  );
}
