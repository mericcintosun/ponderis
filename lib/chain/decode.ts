// Pure decode helpers for subtensor storage values. No network, no polkadot import, so
// they run in tests and in both the server and browser readers.

export const U16 = 65535;

/** Any codec, hex string, comma-grouped string, number or null to a finite number (0 when unreadable). */
export const num = (x: unknown): number => {
  if (x === null || x === undefined) return 0;
  const s = typeof x === "object" && "toString" in (x as object) ? (x as { toString(): string }).toString() : String(x);
  const v = s.startsWith("0x") ? parseInt(s, 16) : Number(s.replace(/,/g, ""));
  return Number.isFinite(v) ? v : 0;
};

/** A polkadot codec's JSON form. */
export const json = <T>(codec: unknown): T => (codec as { toJSON(): T }).toJSON();

/** A u16 fixed-point value (0..65535) to 0..1. */
export const fromU16 = (x: unknown): number => num(x) / U16;

/** A u16 vector codec to a length-n vector normalized to sum 1 (all zeros when the sum is 0). */
export function toVec(c: unknown, n: number): number[] {
  const raw = json<unknown[]>(c).map(num);
  const s = raw.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, i) => (s > 0 ? (raw[i] ?? 0) / s : 0));
}

/**
 * Decode one sparse row of Weights or Bonds ([[uid, u16], ...]) into `row`, which has
 * length n. Entries with uid >= n are dropped.
 */
export function decodeSparseRow(codec: unknown, row: number[]): void {
  const n = row.length;
  for (const [j, w] of json<Array<[number, number]>>(codec)) if (j < n) row[j] = w / U16;
}
