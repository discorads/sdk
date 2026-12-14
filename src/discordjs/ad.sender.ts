import type { InteractionReplyOptions, RepliableInteraction } from 'discord.js';
import { fail, failFrom, ok } from '../core/result.js';
import type { AdDelivery, DiscorAdsClient, GuildContext, Result } from '../index.js';

function isAgeRestricted(interaction: RepliableInteraction): boolean {
  const channel = interaction.channel;
  return channel !== null && 'nsfw' in channel && channel.nsfw === true;
}

function guildContext({
  guild,
  guildLocale,
}: RepliableInteraction<'raw' | 'cached'>): GuildContext {
  return {
    locale: guildLocale,
    name: guild?.name,
    description: guild?.description,
    memberCount: guild?.memberCount,
  };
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
    .requestAd({ nsfw: isAgeRestricted(interaction), ...guildContext(interaction) });
  if (!requested.success) {
    return requested;
  }
  const ad = requested.data;
  let delivery: AdDelivery;
  try {
    const sent = await interaction.followUp(ad.message as unknown as InteractionReplyOptions);
    delivery = { messageId: sent.id, channelId: sent.channelId };
  } catch (error) {
    return failFrom('DELIVERY_FAILED', 'Discord refused the sponsored message', error);
  }
  const confirmed = await ad.confirm(delivery);
  return confirmed.success ? ok(delivery) : confirmed;
}
