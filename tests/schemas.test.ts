import { describe, expect, it } from "vitest";
import { liveResponseSchema, netuidParamSchema } from "../lib/schemas";

describe("netuidParamSchema", () => {
  it("accepts a netuid path segment", () => {
    const r = netuidParamSchema.safeParse("8");
    expect(r.success).toBe(true);
    expect(r.data).toBe(8);
  });

  it.each(["-1", "4096", "abc", "1.5"])("rejects %s", (raw) => {
    expect(netuidParamSchema.safeParse(raw).success).toBe(false);
  });
});

describe("liveResponseSchema", () => {
  it("rejects a failure without a hint", () => {
    expect(liveResponseSchema.safeParse({ ok: false }).success).toBe(false);
    expect(liveResponseSchema.safeParse({ ok: false, error: "upstream_error" }).success).toBe(false);
  });

  it("rejects an unknown error code", () => {
    expect(liveResponseSchema.safeParse({ ok: false, error: "boom", hint: "x" }).success).toBe(false);
  });

  it("accepts a typed failure", () => {
    const r = liveResponseSchema.safeParse({ ok: false, error: "not_configured", hint: "Bundled samples." });
    expect(r.success).toBe(true);
  });
});
