/** Languages an audience can be declared in. */
export type GuildLanguage = 'en' | 'fr' | 'es' | 'de' | 'it';

/** What an administrator declares when turning ads on for a server. */
export interface GuildSettings {
  language: GuildLanguage;
  tagIds: string[];
}

/** The ad settings of a server as DiscorAds stores them. */
export interface Guild extends GuildSettings {
  guildId: string;
  enabled: boolean;
}
