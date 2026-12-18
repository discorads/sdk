import type { REST } from 'discord.js';
import type { EndedAd } from '../index.js';

type Removal = 'deleted' | 'refused' | 'retry';

const MESSAGE_GONE_CODES: ReadonlySet<unknown> = new Set([10003, 10008]);

const REFUSED_STATUSES: ReadonlySet<unknown> = new Set([401, 403]);

function fieldOf(error: unknown, name: 'code' | 'status'): unknown {
  return typeof error === 'object' && error !== null ? Reflect.get(error, name) : undefined;
}

async function deleteMessage(
  rest: Pick<REST, 'delete'>,
  { channelId, messageId }: EndedAd,
): Promise<Removal> {
  try {
    await rest.delete(`/channels/${channelId}/messages/${messageId}`);
    return 'deleted';
  } catch (error) {
    if (MESSAGE_GONE_CODES.has(fieldOf(error, 'code'))) {
      return 'deleted';
    }
    return REFUSED_STATUSES.has(fieldOf(error, 'status')) ? 'refused' : 'retry';
  }
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Deletes the messages of ended ads one at a time, spaced out, and reports what became of each. */
export async function removeEndedAds(
  rest: Pick<REST, 'delete'>,
  ads: readonly EndedAd[],
  spacingMs = 0,
): Promise<void> {
  for (const [index, ad] of ads.entries()) {
    if (index > 0 && spacingMs > 0) {
      await pause(spacingMs);
    }
    const removal = await deleteMessage(rest, ad);
    if (removal === 'deleted') {
      await ad.confirmRemoved();
    } else if (removal === 'refused') {
      await ad.reportRemovalFailed();
    }
  }
}
