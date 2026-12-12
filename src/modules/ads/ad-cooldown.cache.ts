import type { NoAdReason } from '../../core/result/result.js';

interface Hold {
  reason: NoAdReason;
  until: number;
}

/** A wait that still applies to a server. */
export interface ActiveHold {
  reason: NoAdReason;
  remainingSeconds: number;
}

/** Remembers, per server, how long the API asked to wait before the next ad request. */
export class AdCooldownCache {
  private readonly holds = new Map<string, Hold>();

  hold(guildId: string, reason: NoAdReason, seconds: number): void {
    this.holds.set(guildId, { reason, until: Date.now() + seconds * 1000 });
  }

  active(guildId: string): ActiveHold | undefined {
    const hold = this.holds.get(guildId);
    if (!hold) {
      return undefined;
    }
    const remainingMs = hold.until - Date.now();
    if (remainingMs <= 0) {
      this.holds.delete(guildId);
      return undefined;
    }
    return { reason: hold.reason, remainingSeconds: Math.ceil(remainingMs / 1000) };
  }

  release(guildId: string): void {
    this.holds.delete(guildId);
  }
}
