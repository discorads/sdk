import type { InteractionReplyOptions, RepliableInteraction } from 'discord.js';
import { fail, failFrom, ok } from '../core/result.js';
import type { AdDelivery, DiscorAdsClient, EndedAd, GuildContext, Result } from '../index.js';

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

const MESSAGE_GONE_CODES: ReadonlySet<unknown> = new Set([10003, 10008]);

function isMessageGone(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    MESSAGE_GONE_CODES.has(Reflect.get(error, 'code'))
  );
}

async function deleteMessage(
  interaction: RepliableInteraction,
  { channelId, messageId }: EndedAd,
): Promise<boolean> {
  try {
    await interaction.client.rest.delete(`/channels/${channelId}/messages/${messageId}`);
    return true;
  } catch (error) {
    return isMessageGone(error);
  }
}

async function removeEndedAds(interaction: RepliableInteraction, ads: EndedAd[]): Promise<void> {
  await Promise.all(
    ads.map(async (ad) => {
      if (await deleteMessage(interaction, ad)) {
        await ad.confirmRemoved();
      }
    }),
  );
}

/** Posts an ad as a follow-up to an answered interaction, and deletes the ads that ended. */
export async function sendAd(
  client: DiscorAdsClient,
  interaction: RepliableInteraction,
): Promise<Result<AdDelivery>> {
  if (!interaction.inGuild()) {
    return fail('CHANNEL_NOT_ELIGIBLE', 'Ads are only shown on servers.');
  }
  const guild = client.guild(interaction.guildId);
  const requested = await guild.requestAd({
    nsfw: isAgeRestricted(interaction),
    ...guildContext(interaction),
  });
  void removeEndedAds(interaction, guild.takeEndedAds());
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
