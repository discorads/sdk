import { en } from './en.js';
import { fr } from './fr.js';

/** The languages the command speaks. */
export type CommandLocale = 'en' | 'fr';

/** A title and the sentence under it. */
export interface CardText {
  title: string;
  body: string;
}

/** Every text the command can show, in one language. */
export interface CommandMessages {
  footer: string;
  statusOn: CardText;
  statusOff: (since: string | null) => CardText;
  enabled: CardText;
  disabled: CardText;
  failed: CardText;
}

/** The command's texts, by language. */
export const COMMAND_MESSAGES: Record<CommandLocale, CommandMessages> = { en, fr };

/** Picks the command language from the locale Discord reports for the member. */
export function commandLocale(discordLocale: string): CommandLocale {
  return discordLocale.startsWith('fr') ? 'fr' : 'en';
}
