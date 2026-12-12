import type { APIComponentInContainer } from 'discord.js';

/** What a DiscorAds card says, and the controls it carries. */
export interface Card {
  title: string;
  body: string;
  footer: string;
  failed?: boolean;
  controls?: APIComponentInContainer[];
}
