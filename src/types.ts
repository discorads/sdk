import type { Result } from './result.js';

/** Languages an audience can be declared in. */
export type GuildLanguage = 'en' | 'fr' | 'es' | 'de' | 'it';

/** Whether a key serves real ads or sandbox ads. */
export type ApplicationMode = 'live' | 'test';

/** The application an API key belongs to. */
export interface Application {
  id: string;
  name: string;
  mode: ApplicationMode;
}

/** A topic a server administrator can pick to describe the audience. */
export interface Tag {
  id: string;
  name: string;
}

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
