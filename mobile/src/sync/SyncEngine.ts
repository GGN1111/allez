import type { SyncRequest, SyncResponse } from '@allez/api-client';
import type { LogStore } from '../db/LogStore';

/** Sends waiting edits and saves what changed elsewhere. It knows nothing about screens, timers or the network. */
export class SyncEngine {
  private running: Promise<void> | null = null;

  constructor(
    private readonly store: LogStore,
    private readonly send: (request: SyncRequest) => Promise<SyncResponse>,
  ) {}

  /** Calls made while a sync runs share it. */
  sync(): Promise<void> {
    this.running ??= this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Resolves when no request is under way, whatever its outcome. */
  async settled() {
    await this.running?.catch(() => undefined);
  }

  private async run() {
    // Usually one round. More when over 500 edits are waiting, or the user keeps logging during the sync.
    // The limit guards against a loop if the server ever stops answering for a row.
    for (let round = 0; round < 50; round++) {
      const { changes, sent } = this.store.nextBatch();
      if (round > 0 && sent.length === 0) return;
      const response = await this.send({ cursor: this.store.cursor, changes });
      this.store.applyResponse(response, sent);
    }
  }
}
