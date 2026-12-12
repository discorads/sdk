import type { InteractionReplyOptions, RepliableInteraction } from 'discord.js';
import type { DiscorAdsClient } from '../client.js';
import { fail, ok, type Result } from '../result.js';
import type { AdDelivery, AdMessage } from '../types.js';

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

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
    return fail('DELIVERY_FAILED', `Discord refused the sponsored message: ${describe(error)}`);
  }
  const confirmed = await ad.confirm(delivery);
  return confirmed.success ? ok(delivery) : confirmed;
}
