import type { Result } from '../../core/result/result.js';

/** A Discord message payload, ready to pass to a send or follow-up call. */
export interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

/** An ad to post, with the call that reports it was posted. */
export interface Ad {
  id: string;
  message: AdMessage;
  sandbox: boolean;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

/** Where the ad ended up once posted. */
export interface AdDelivery {
  messageId: string;
  channelId: string;
}

/** Options of a single ad request. */
export interface RequestAdOptions {
  nsfw?: boolean;
}
