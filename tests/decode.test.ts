import { describe, expect, it } from "vitest";
import { decodeSparseRow, fromU16, num, toVec } from "../lib/chain/decode";

const codec = <T>(value: T) => ({ toJSON: () => value, toString: () => JSON.stringify(value) });

describe("num", () => {
  it("reads hex strings", () => {
    // 0x10 = 1 * 16 + 0 = 16
    expect(num("0x10")).toBe(16);
  });
  it("reads comma-grouped strings", () => {
    expect(num("1,234")).toBe(1234);
  });
  it("reads null and undefined as 0", () => {
    expect(num(null)).toBe(0);
    expect(num(undefined)).toBe(0);
  });
  it("reads unparseable text as 0", () => {
    expect(num("not a number")).toBe(0);
  });
});

describe("u16 decoding", () => {
  it("decodes 65535 to 1 and 0 to 0", () => {
    expect(fromU16(65535)).toBe(1);
    expect(fromU16(0)).toBe(0);
  });

  it("decodes a sparse weight row and drops uids past n", () => {
    const row = [0, 0, 0];
    // [[uid, u16], ...]: uid 0 gets 65535 / 65535 = 1, uid 2 gets 32768 / 65535, uid 9 is dropped.
    decodeSparseRow(codec([[0, 65535], [2, 32768], [9, 65535]]), row);
    expect(row[0]).toBe(1);
    expect(row[1]).toBe(0);
    expect(row[2]).toBeCloseTo(32768 / 65535, 12);
  });

  it("normalizes a u16 vector to sum 1 and pads to n", () => {
    // [65535, 0] has sum 65535: [1, 0], padded with 0 to length 3.
    expect(toVec(codec([65535, 0]), 3)).toEqual([1, 0, 0]);
    // An all-zero vector stays all zero instead of dividing by 0.
    expect(toVec(codec([0, 0]), 2)).toEqual([0, 0]);
  });
});
