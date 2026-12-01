// Edge validation. API routes parse their inputs here before any other logic, and the
// workbench parses the live route's reply here before trusting it.
import { z } from "zod";
import type { Snapshot } from "./types";

/** Path parameter for /api/subnets/[netuid] and /api/subnets/[netuid]/live. */
export const netuidParamSchema = z.coerce.number().int().min(0).max(4095);

export const errorCodeSchema = z.enum([
  "invalid_input",
  "not_found",
  "upstream_timeout",
  "upstream_error",
  "parse_failure",
  "not_configured",
]);

const paramsSchema = z.object({
  kappa: z.number(),
  bondsPenalty: z.number(),
  bondsMovingAverage: z.number(),
});

/** Mirrors the Snapshot interface in lib/types.ts. */
export const snapshotSchema = z.object({
  netuid: z.number().int(),
  label: z.string(),
  source: z.enum(["sample", "live"]),
  block: z.number().int(),
  capturedAt: z.string(),
  endpoint: z.string().nullable(),
  n: z.number().int(),
  stake: z.array(z.number()),
  permit: z.array(z.boolean()),
  active: z.array(z.boolean()),
  weights: z.array(z.array(z.number())),
  bondsPrev: z.array(z.array(z.number())).nullable(),
  chainIncentive: z.array(z.number()),
  chainDividends: z.array(z.number()),
  params: paramsSchema,
});

// Compile-time guard: a parsed snapshot is assignable to Snapshot. If the interface
// changes without this schema, the build fails here.
export const asSnapshot = (x: z.infer<typeof snapshotSchema>): Snapshot => x;

export const failureSchema = z.object({
  ok: z.literal(false),
  error: errorCodeSchema,
  hint: z.string(),
});

/** Body of GET /api/subnets/[netuid]/live. */
export const liveResponseSchema = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    data: snapshotSchema,
    source: z.literal("live"),
    block: z.number().int(),
  }),
  failureSchema,
]);

export type LiveResponse = z.infer<typeof liveResponseSchema>;
