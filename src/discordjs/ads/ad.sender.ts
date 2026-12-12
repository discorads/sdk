import type { InteractionReplyOptions, RepliableInteraction } from 'discord.js';
import { fail, ok } from '../../core/result/result.js';
import type { AdDelivery, AdMessage, DiscorAdsClient, Result } from '../../index.js';
import { deliveryFailed } from '../shared/delivery.js';

/** Posts sponsored messages after interactions and confirms them. */
export class AdSender {
  constructor(private readonly client: DiscorAdsClient) {}

  /** Posts an ad as a follow-up to an interaction the bot has already answered. */
  async send(interaction: RepliableInteraction): Promise<Result<AdDelivery>> {
    if (!interaction.inGuild()) {
      return fail('CHANNEL_NOT_ELIGIBLE', 'Ads are only shown on servers.');
    }
    const requested = await this.client
      .guild(interaction.guildId)
      .requestAd({ nsfw: this.isAgeRestricted(interaction) });
    if (!requested.success) {
      return requested;
    }
    const ad = requested.data;
    let delivery: AdDelivery;
    try {
      const sent = await interaction.followUp(this.payload(ad.message));
      delivery = { messageId: sent.id, channelId: sent.channelId };
    } catch (error) {
      return deliveryFailed('Discord refused the sponsored message', error);
    }
    const confirmed = await ad.confirm(delivery);
    return confirmed.success ? ok(delivery) : confirmed;
  }

  private payload(message: AdMessage): InteractionReplyOptions {
    return message as unknown as InteractionReplyOptions;
  }

  private isAgeRestricted(interaction: RepliableInteraction): boolean {
    const channel = interaction.channel;
    return channel !== null && 'nsfw' in channel && channel.nsfw === true;
  }
}

/** Posts a sponsored message as a follow-up to an interaction the bot has already answered. */
export function sendAd(
  client: DiscorAdsClient,
  interaction: RepliableInteraction,
): Promise<Result<AdDelivery>> {
  return new AdSender(client).send(interaction);
}
