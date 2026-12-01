// Real adapter (ADAPTER_MODE=real). Server only: lib/adapter.ts is its one importer.
//
// readLive reads SubtensorModule storage from finney on the server through the shared
// reader, with one retry on the archive node.
// listSubnets, getSnapshot and listRuns delegate to the fake adapter on purpose: they are
// the bench samples, labelled "Bundled sample", and keeping them local means no network
// call happens at build time (generateStaticParams) or on every page render.

import { fakeAdapter, type PonderisAdapter } from "./adapter";
import { readSnapshotWithRetry } from "./chain/read-snapshot";
import { toFailure } from "./errors";

export const realAdapter: PonderisAdapter = {
  listSubnets: () => fakeAdapter.listSubnets(),
  getSnapshot: (netuid) => fakeAdapter.getSnapshot(netuid),
  listRuns: () => fakeAdapter.listRuns(),
  async readLive(netuid) {
    try {
      const snapshot = await readSnapshotWithRetry(netuid);
      return { ok: true, snapshot, via: "server" };
    } catch (e) {
      return { ok: false, ...toFailure(e) };
    }
  },
};
