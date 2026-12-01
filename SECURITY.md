# SECURITY: Ponderis

Ponderis is a read-only tool. It reads public chain storage, runs the Yuma engine in the browser and writes nothing anywhere except this browser's own storage.

## Contracts and chain

No contract is deployed and none is called. Ponderis only reads Bittensor finney (mainnet) storage over a public, keyless websocket RPC:

- primary: `wss://entrypoint-finney.opentensor.ai:443`
- fallback, tried once: `wss://archive.chain.opentensor.ai:443`

The primary can be overridden with `NEXT_PUBLIC_SUBTENSOR_RPC`; that value is public configuration, not a secret. Every value read from the chain or from the live route is parsed with zod (`lib/schemas.ts`) before the app uses it.

## Wallet permissions

None. Ponderis never asks for a wallet connection, a signature, a transaction or an approval. No wallet library is installed.

## Approvals and spenders

None. Ponderis holds no funds, submits no extrinsic and grants no allowance to anyone.

## Source

`https://github.com/mericcintosun/ponderis`

Data stored, and where:

- Browser `localStorage` only, under the key prefix `ponderis.`: runs saved with Share link (at most 20) and the last live snapshot per netuid. Both are schema-validated on read, so a tampered entry is ignored instead of trusted. "Clear this browser's runs" on `/activity` removes every `ponderis.` key.
- No server database, no cookies, no analytics, no accounts.

Response headers sent on every route (`next.config.ts`):

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

Workbench links are bounded on the server: `k`, `bp`, `top`, `target` and `live` go through `scenarioQuerySchema` in `lib/schemas.ts`, and an out-of-range value opens the default scenario. The live route validates the netuid with `netuidParamSchema` before it opens a connection.

Known open items (low to medium severity, tracked in HANDOFF.md): no per-IP rate limit on `GET /api/subnets/[netuid]/live`, and no Content Security Policy yet.
