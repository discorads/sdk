import type { GuildLanguage } from '../types.js';

/** The languages the setup command speaks. */
export type CommandLocale = 'en' | 'fr';

/** Every sentence the setup command can show, in one language. */
export interface CommandMessages {
  pickTopics: string;
  topicsPlaceholder: string;
  enabled: string;
  disabled: string;
  statusOn: (language: GuildLanguage, topics: number) => string;
  statusOff: string;
  failed: string;
}

/** The setup command's sentences, by language. */
export const COMMAND_MESSAGES: Record<CommandLocale, CommandMessages> = {
  en: {
    pickTopics:
      'Pick the topics that describe this server. Sponsored messages are matched on them.',
    topicsPlaceholder: 'Topics of this server',
    enabled:
      'Sponsored messages are now on for this server. Run `/discorads disable` to stop them.',
    disabled: 'Sponsored messages are now off for this server.',
    statusOn: (language, topics) =>
      `Sponsored messages are on. Language: ${language}. Topics picked: ${topics}.`,
    statusOff:
      'Sponsored messages are off for this server. Run `/discorads setup` to turn them on.',
    failed: 'DiscorAds could not be reached. Try again in a moment.',
  },
  fr: {
    pickTopics:
      'Choisissez les thèmes qui décrivent ce serveur. Les messages sponsorisés sont choisis selon eux.',
    topicsPlaceholder: 'Thèmes de ce serveur',
    enabled:
      'Les messages sponsorisés sont activés sur ce serveur. Lancez `/discorads disable` pour les arrêter.',
    disabled: 'Les messages sponsorisés sont désactivés sur ce serveur.',
    statusOn: (language, topics) =>
      `Les messages sponsorisés sont activés. Langue : ${language}. Thèmes choisis : ${topics}.`,
    statusOff:
      'Les messages sponsorisés sont désactivés sur ce serveur. Lancez `/discorads setup` pour les activer.',
    failed: 'DiscorAds est injoignable. Réessayez dans un instant.',
  },
};

/** Picks the command language from the locale Discord reports for the member. */
export function commandLocale(discordLocale: string): CommandLocale {
  return discordLocale.startsWith('fr') ? 'fr' : 'en';
}
