import { describe, expect, it } from "vitest";
import { liveResponseSchema, netuidParamSchema, scenarioQuerySchema } from "../lib/schemas";

describe("scenarioQuerySchema", () => {
  it.each([
    ["k", "9", undefined],
    ["top", "0", undefined],
    ["target", "-1", undefined],
    ["k", "0.60", 0.6],
    ["top", "2.5", undefined],
    ["bp", "", undefined],
    ["target", "255", 255],
  ] as const)("%s=%s gives %s", (key, raw, expected) => {
    const r = scenarioQuerySchema.parse({ [key]: raw });
    expect(r[key]).toBe(expected);
  });

  it("opens the default scenario on a link with no query", () => {
    const r = scenarioQuerySchema.parse({});
    expect(r.k).toBeUndefined();
    expect(r.live).toBeUndefined();
  });

  it("reads live only as the literal 1", () => {
    expect(scenarioQuerySchema.parse({ live: "1" }).live).toBe("1");
    expect(scenarioQuerySchema.parse({ live: "true" }).live).toBeUndefined();
  });
});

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
