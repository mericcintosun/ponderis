# IDENTITY (contract; every later phase obeys this file)

DIRECTION: D3 conservatory
GROUND: #0e1a12 glasshouse-green
SURFACE: #142418
DEEP: #1c3122
LINE: #2c4633
INK: #ecf2e8
ACCENT: #ef6a4d warm-coral
ON_ACCENT: #0e1a12
SECOND: #d9a441 gold
OK: #69a56f
WARN: #e0b84e
BAD: #ef6a5a
FONT_DISPLAY: F3 Instrument Serif (next/font/google: Instrument_Serif, weight: ["400"] is required)
FONT_BODY: Instrument Sans (next/font/google: Instrument_Sans)
FONT_MONO: none
STRUCTURE: S4 app-shell
ARCHETYPE: L6 rail
MOTION: M1 rise, prefix ponderis-
KIT: K4 spring
RADIUS: soft
HEADER: solid ground, border-b in LINE, sticky
LOGO_POLICY: brand-mark

## Why

The farm assigned this identity so that no two projects share a look, a route map or an interaction style. The most recent projects it differs from: Green Shift Hacks (D10, S6, L3, K2); SafeSpace Hacks - Judges Needed (D11, S1, L4, K1); SLAY HACKS (D18, S5, L2, K7). It is not a suggestion. Tie the product's own nouns to it; do not swap any row for a familiar one.

## Direction: D3 conservatory

Deep green-black glasshouse at dusk, organic shapes, warm light.

Surface treatment: Soft organic blobs and leaf-like curves as section dividers, warm apricot light as a single radial glow, thin gold rules, rounded panels a shade lighter than the ground.

Every hex in app/globals.css comes from the key block above. RADIUS soft means 0.375rem on every card, panel and control. ON_ACCENT is the text color on an ACCENT fill. The semantic colors (OK, WARN, BAD) mark state only, never brand.

## Structure: S4 app-shell

A persistent application shell with a rail on every route; no marketing page anywhere.

Route map (name the bracketed parts with the product's own words):
- `/` : the overview with a welcome state built from the seed
- `/<entities>` : the list of the product's main records, with filter and search
- `/<entities>/[id]` : the record detail, where the core action happens
- `/activity` : the history of what happened (or `/settings` when history makes no sense)

Rules:
- the rail (mark, sections, one primary action) persists on every route and collapses to a bottom bar on mobile
- the overview is useful on first load: seeded records, one obvious next action
- list and detail are real routes; a detail link can be opened cold

## Archetype: L6 rail (the composition of the home route)

A persistent left rail (mark, nav, ONE CTA) with the content pane on the right; the home route IS the app shell with a welcome state; no marketing hero exists.

MUSTs: the rail persists across routes; the welcome state uses real seed data; the rail holds the only CTA.
Bans: a marketing hero above the shell; a second nav in a header.

## Motion: M1 rise (the entrance signature)

translateY(18px) to 0 plus fade, cubic-bezier(0.16, 1, 0.3, 1), 500ms. One keyframe block implements it; every keyframe name starts with `ponderis-`. A `prefers-reduced-motion: reduce` block disables it.

## Interaction kit: K4 spring

react-spring with use-gesture: physical drag, throw and settle.

Packages for package.json dependencies: "@react-spring/web": "^10.1.2", "@use-gesture/react": "^10.3.1".

Typical import: `import { useSpring, useSprings, animated } from "@react-spring/web"; import { useDrag } from "@use-gesture/react";`

Signature interactions (the scaffold ships the first; all three exist by the end of the frontend phase):
1. a throwable card deck or draggable slider of the seed records (`useDrag` with velocity feeding `useSpring`)
2. a spring-driven figure or gauge that overshoots and settles whenever the core value changes
3. a pointer-following tilt or magnetic pull on the hero artifact or the primary control

Rules:
- set `touch-action` on every draggable element
- every drag has a keyboard or button alternative
- add the packages above to package.json `dependencies` (and `devDependencies` where listed) with exactly these ranges; the runner installs them
- every import of a kit package lives in a component that starts with `"use client"`
- server HTML must be readable with JavaScript off: never server-render content at opacity 0 or off screen; animate from the visible state or on interaction
- honor `prefers-reduced-motion: reduce`: the content and every control stay usable with motion off
- every interaction is driven by the real seed data; a decorative animation with no product meaning does not count as a signature

## Amendments (append-only; later phases add dated lines here, never edit anything above)

- 2026-12-01: kit interaction 3 is a magnetic pull on the rail CTA "Price a collusion" (components/magnetic-cta.tsx), strength = 1 - cheapest bench share, clamped 0.3 to 1.
