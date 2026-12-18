import type { NoAdReason } from '../core/result.js';

interface Wait {
  reason: NoAdReason;
  until: number;
}

/** The wait the API set for each server, before which the SDK asks for no ad there. */
export class WaitStore {
  private readonly waits = new Map<string, Wait>();

  start(guildId: string, reason: NoAdReason, seconds: number): void {
    this.waits.set(guildId, { reason, until: Date.now() + seconds * 1000 });
  }

  remaining(guildId: string): { reason: NoAdReason; seconds: number } | undefined {
    const wait = this.waits.get(guildId);
    const remainingMs = (wait?.until ?? 0) - Date.now();
    if (!wait || remainingMs <= 0) {
      return undefined;
    }
    return { reason: wait.reason, seconds: Math.ceil(remainingMs / 1000) };
  }

  clear(guildId: string): void {
    this.waits.delete(guildId);
  }
}
