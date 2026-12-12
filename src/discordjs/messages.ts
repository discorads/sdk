import type { GuildLanguage } from '../types.js';

/** The languages the setup command speaks. */
export type CommandLocale = 'en' | 'fr';

/** A title and the sentence under it. */
export interface CardText {
  title: string;
  body: string;
}

/** Every text the setup command can show, in one language. */
export interface CommandMessages {
  footer: string;
  topicsPlaceholder: string;
  pickTopics: (language: string) => CardText;
  alreadyOn: (language: string, topics: number, chosenLanguage: string) => CardText;
  enabled: (language: string, topics: number) => CardText;
  disabled: CardText;
  statusOn: (language: string, topics: number) => CardText;
  statusOff: CardText;
  failed: CardText;
}

/** The name of each audience language, in that language. */
export const LANGUAGE_NAMES: Record<GuildLanguage, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
  it: 'Italiano',
};

/** The setup command's texts, by language. */
export const COMMAND_MESSAGES: Record<CommandLocale, CommandMessages> = {
  en: {
    footer: 'DiscorAds · Sponsored messages for Discord bots',
    topicsPlaceholder: 'Topics of this server',
    pickTopics: (language) => ({
      title: 'Set up sponsored messages',
      body: `**Language:** ${language}\nPick the topics that describe this server. Sponsored messages are matched on them, never on your members.`,
    }),
    alreadyOn: (language, topics, chosenLanguage) => ({
      title: 'Sponsored messages are already on',
      body: `**Language:** ${language}\n**Topics picked:** ${topics}\nYour topics are selected below. Change them to update this server; its language will be set to ${chosenLanguage}.`,
    }),
    enabled: (language, topics) => ({
      title: 'Sponsored messages are on',
      body: `**Language:** ${language}\n**Topics picked:** ${topics}\nRun \`/discorads disable\` to stop them at any time.`,
    }),
    disabled: {
      title: 'Sponsored messages are off',
      body: 'This server no longer receives sponsored messages. Run `/discorads setup` to turn them back on.',
    },
    statusOn: (language, topics) => ({
      title: 'Sponsored messages are on',
      body: `**Language:** ${language}\n**Topics picked:** ${topics}`,
    }),
    statusOff: {
      title: 'Sponsored messages are off',
      body: 'Run `/discorads setup` to turn them on for this server.',
    },
    failed: {
      title: 'DiscorAds could not be reached',
      body: 'Nothing was changed. Try again in a moment.',
    },
  },
  fr: {
    footer: 'DiscorAds · Messages sponsorisés pour bots Discord',
    topicsPlaceholder: 'Thèmes de ce serveur',
    pickTopics: (language) => ({
      title: 'Configurer les messages sponsorisés',
      body: `**Langue :** ${language}\nChoisissez les thèmes qui décrivent ce serveur. Les messages sponsorisés sont choisis selon eux, jamais selon vos membres.`,
    }),
    alreadyOn: (language, topics, chosenLanguage) => ({
      title: 'Les messages sponsorisés sont déjà activés',
      body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}\nVos thèmes sont sélectionnés ci-dessous. Modifiez-les pour mettre ce serveur à jour ; sa langue deviendra ${chosenLanguage}.`,
    }),
    enabled: (language, topics) => ({
      title: 'Les messages sponsorisés sont activés',
      body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}\nLancez \`/discorads disable\` pour les arrêter à tout moment.`,
    }),
    disabled: {
      title: 'Les messages sponsorisés sont désactivés',
      body: 'Ce serveur ne reçoit plus de messages sponsorisés. Lancez `/discorads setup` pour les réactiver.',
    },
    statusOn: (language, topics) => ({
      title: 'Les messages sponsorisés sont activés',
      body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}`,
    }),
    statusOff: {
      title: 'Les messages sponsorisés sont désactivés',
      body: 'Lancez `/discorads setup` pour les activer sur ce serveur.',
    },
    failed: {
      title: 'DiscorAds est injoignable',
      body: "Rien n'a été modifié. Réessayez dans un instant.",
    },
  },
};

/** Picks the command language from the locale Discord reports for the member. */
export function commandLocale(discordLocale: string): CommandLocale {
  return discordLocale.startsWith('fr') ? 'fr' : 'en';
}
