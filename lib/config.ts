// The one module that reads process.env. Everything else imports constants from here.
// No secrets live here: every value is public configuration, so client files may import
// the timeout constants. Relative imports only, so tsx scripts can load it.

/** Primary subtensor websocket. Public keyless finney entrypoint unless overridden. */
export const RPC_PRIMARY = process.env.NEXT_PUBLIC_SUBTENSOR_RPC || "wss://entrypoint-finney.opentensor.ai:443";

/** Tried once when the primary endpoint fails. */
export const RPC_FALLBACK = "wss://archive.chain.opentensor.ai:443";

export const CONNECT_TIMEOUT_MS = 10_000;
export const METADATA_TIMEOUT_MS = 20_000;
export const READ_TIMEOUT_MS = 30_000;

/** Retries after the first attempt. The reader makes at most RETRY_COUNT + 1 attempts. */
export const RETRY_COUNT = 1;

/** Upper bound for the live API route (mirrored as maxDuration in the route file). */
export const LIVE_ROUTE_MAX_SECONDS = 60;

export const LOG_PREFIX = "[core]";

/** Raw ADAPTER_MODE value. Only lib/adapter.ts interprets it. */
export function rawAdapterMode(): string | undefined {
  return process.env.ADAPTER_MODE;
}

/** Comma list of uploaded brand image names, filled by next.config.ts at build time. */
export const BRAND_FILES_RAW = process.env.NEXT_PUBLIC_BRAND_FILES ?? "";

/**
 * How long the workbench waits for the server live route before it hands over to the
 * browser read. A recorded snapshot already covers the screen while it waits.
 */
export const SERVER_READ_BUDGET_MS = 8_000;

// The demo scenario the rail CTA and the overview link open:
// mirrors the README demo-netuid proof block (SN 27, target UID 255, top 5; the block is named there).
export const DEMO_NETUID = 27;
export const DEMO_PATH = "/subnets/27?live=1&k=0.50&target=255&top=5";

/** Netuids the proof script reads live, in order. The first qualifying one is the demo netuid. */
export const PROOF_NETUIDS = process.env.PROOF_NETUIDS || "8,19,27,1,4,9,51,64";
