import type { GuildLanguage } from '../../../index.js';
import { en } from './en.js';
import { fr } from './fr.js';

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
export const COMMAND_MESSAGES: Record<CommandLocale, CommandMessages> = { en, fr };

/** Picks the command language from the locale Discord reports for the member. */
export function commandLocale(discordLocale: string): CommandLocale {
  return discordLocale.startsWith('fr') ? 'fr' : 'en';
}
