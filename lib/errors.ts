// Typed failure codes shared by the chain reader, the adapter, the API routes and the
// workbench. Callers switch on the code, never on message text, and a provider's own
// error message never reaches a response body.

export type ErrorCode =
  | "invalid_input"
  | "not_found"
  | "upstream_timeout"
  | "upstream_error"
  | "parse_failure"
  | "not_configured";

export const ERROR_CODES: readonly ErrorCode[] = [
  "invalid_input",
  "not_found",
  "upstream_timeout",
  "upstream_error",
  "parse_failure",
  "not_configured",
];

export class ChainReadError extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode, message?: string) {
    super(message ?? HINTS[code]);
    this.name = "ChainReadError";
    this.code = code;
  }
}

export const HINTS: Record<ErrorCode, string> = {
  invalid_input: "A netuid is a whole number from 0 to 4095.",
  not_found: "This subnet has no registered UIDs on finney right now.",
  upstream_timeout: "The public finney RPC did not answer in time. Try again or use the browser read.",
  upstream_error: "The public finney RPC refused the connection or the read. Try again or use the browser read.",
  parse_failure: "The chain answered, but the reply did not decode into a snapshot.",
  not_configured: "The server adapter runs on bundled samples (ADAPTER_MODE=fake). Your browser reads finney directly instead.",
};

export function isErrorCode(x: unknown): x is ErrorCode {
  return typeof x === "string" && (ERROR_CODES as readonly string[]).includes(x);
}

/** Map any thrown value to a public { error, hint } pair. Unknown errors become upstream_error. */
export function toFailure(e: unknown): { error: ErrorCode; hint: string } {
  const code: ErrorCode = e instanceof ChainReadError ? e.code : "upstream_error";
  return { error: code, hint: HINTS[code] };
}
