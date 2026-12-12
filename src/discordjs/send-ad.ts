import type { InteractionReplyOptions, RepliableInteraction } from 'discord.js';
import { fail, ok } from '../core/result.js';
import type { AdDelivery, AdMessage, DiscorAdsClient, Result } from '../index.js';
import { deliveryFailed } from './delivery.js';

function discordPayload(message: AdMessage): InteractionReplyOptions {
  return message as unknown as InteractionReplyOptions;
}

function isAgeRestricted(interaction: RepliableInteraction): boolean {
  const channel = interaction.channel;
  return channel !== null && 'nsfw' in channel && channel.nsfw === true;
}

/** Posts a sponsored message as a follow-up to an interaction the bot has already answered. */
export async function sendAd(
  client: DiscorAdsClient,
  interaction: RepliableInteraction,
): Promise<Result<AdDelivery>> {
  if (!interaction.inGuild()) {
    return fail('CHANNEL_NOT_ELIGIBLE', 'Ads are only shown on servers.');
  }
  const requested = await client
    .guild(interaction.guildId)
    .requestAd({ nsfw: isAgeRestricted(interaction) });
  if (!requested.success) {
    return requested;
  }
  const ad = requested.data;
  let delivery: AdDelivery;
  try {
    const sent = await interaction.followUp(discordPayload(ad.message));
    delivery = { messageId: sent.id, channelId: sent.channelId };
  } catch (error) {
    return deliveryFailed('Discord refused the sponsored message', error);
  }
  const confirmed = await ad.confirm(delivery);
  return confirmed.success ? ok(delivery) : confirmed;
}
