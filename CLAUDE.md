# CLAUDE.md

IDENTITY.md is law; colors only through tokens.

## Commands

- `npm install`
- `npm run dev`
- `npm run build`
- `npm run seed` (writes `fixtures/bench.json`)

## Stack

- Next.js 15 App Router, TypeScript strict, React 19.
- Tailwind v4 with `@theme` in `app/globals.css`. There is no tailwind config.
- `@polkadot/api` 16, loaded only by dynamic import in `lib/chain/read-snapshot.ts`, shared by the server adapter and the browser read. `serverExternalPackages` keeps it out of the server bundle.
- `lib/config.ts` is the only file that reads `process.env`. Errors are typed codes from `lib/errors.ts`; edge input goes through `lib/schemas.ts` (zod).
- `npm test` (Vitest, `tests/`), `npm run proof` (writes the README proof blocks).
- Data flows through `lib/adapter.ts` (`getAdapter()`, `ADAPTER_MODE=fake|real`). Pages and `app/api/**` never import sample literals directly.

## Never touch

- `public/illustrations/`
- `public/logo.svg`
- `lib/yuma.ts` math, without asking first

## Vercel guardrails

- No runtime filesystem writes. Build-time code in `next.config.ts` and `scripts/` may write.
- `useSearchParams` only under `Suspense`.
- No Node-only APIs in edge paths.
- No custom server and no `output: export`.
- Every `process.env.X` is mirrored in `.env.example`.

## Context

when compacting preserve the list of modified files and test commands
