const ROOT = '/sdk/v1';

/** Every path of the DiscorAds API the SDK calls. */
export const routes = {
  application: `${ROOT}/me`,
  tags: `${ROOT}/tags`,
  guild: (guildId: string) => `${ROOT}/guilds/${encodeURIComponent(guildId)}`,
  guildAds: (guildId: string) => `${ROOT}/guilds/${encodeURIComponent(guildId)}/ads`,
  adDelivered: (adId: string) => `${ROOT}/ads/${encodeURIComponent(adId)}/delivered`,
};
