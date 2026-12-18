import type { Client } from 'discord.js';
import type { DiscorAdsClient, Shards } from '../index.js';
import { removeEndedAds } from './ad.remover.js';

const FALLBACK_POLL_SECONDS = 60;

/** The shards a discord.js client holds when a sharding manager started it, none otherwise. */
export function shardsOf(client: Client): Shards | undefined {
  const shard = client.shard;
  return shard ? { ids: shard.ids, count: shard.count } : undefined;
}

/** Deletes in the background, while the client is ready, the messages of the ads that ended. */
export function pollEndedAds(
  discorads: DiscorAdsClient,
  client: Client,
  shards: Shards | undefined,
): void {
  const schedule = (delayMs: number) => {
    setTimeout(() => {
      void tick();
    }, delayMs).unref?.();
  };
  const tick = async () => {
    if (!client.isReady()) {
      return;
    }
    const startedAt = Date.now();
    const listed = await discorads.ads.listEnded(shards);
    const intervalMs =
      (listed.success ? listed.data.retryAfterSeconds : FALLBACK_POLL_SECONDS) * 1000;
    if (listed.success && listed.data.ads.length > 0) {
      await removeEndedAds(client.rest, listed.data.ads, intervalMs / listed.data.ads.length);
    }
    schedule(Math.max(0, intervalMs - (Date.now() - startedAt)));
  };
  schedule(Math.random() * FALLBACK_POLL_SECONDS * 1000);
}
