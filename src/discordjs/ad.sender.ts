import type { RepliableInteraction } from 'discord.js';
import { fail, failFrom, ok } from '../core/result.js';
import type { AdDelivery, DiscorAdsClient, GuildContext, Result } from '../index.js';
import { removeEndedAds } from './ad.remover.js';
import { EPHEMERAL } from './message.flags.js';

/** Options of `sendAd`. */
export interface SendAdOptions {
  ephemeral?: boolean;
}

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

/** Posts an ad as a follow-up to an answered interaction, and deletes the ads that ended. */
export async function sendAd(
  client: DiscorAdsClient,
  interaction: RepliableInteraction,
  options: SendAdOptions = {},
): Promise<Result<AdDelivery>> {
  if (!interaction.inGuild()) {
    return fail('CHANNEL_NOT_ELIGIBLE', 'Ads are only shown on servers.');
  }
  const requested = await client.ads.request(interaction.guildId, {
    nsfw: isAgeRestricted(interaction),
    ...guildContext(interaction),
  });
  void removeEndedAds(interaction.client.rest, client.ads.takeEnded(interaction.guildId));
  if (!requested.success) {
    return requested;
  }
  const ad = requested.data;
  let delivery: AdDelivery;
  try {
    const sent = await interaction.followUp(
      options.ephemeral ? { ...ad.message, flags: EPHEMERAL } : ad.message,
    );
    delivery = { messageId: sent.id, channelId: sent.channelId };
  } catch (error) {
    return failFrom('DELIVERY_FAILED', 'Discord refused the sponsored message', error);
  }
  const confirmed = await ad.confirm(delivery);
  return confirmed.success ? ok(delivery) : confirmed;
}
