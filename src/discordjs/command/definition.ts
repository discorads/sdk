import type { RESTPostAPIChatInputApplicationCommandsJSONBody } from 'discord.js';
import type { GuildLanguage } from '../../index.js';
import { LANGUAGE_NAMES } from '../locales/index.js';

const TOPICS_MENU_PREFIX = 'discorads:topics:';
const MANAGE_SERVER_PERMISSION = '32';
const SERVER_CONTEXT = 0;
const SUBCOMMAND = 1;
const STRING_OPTION = 3;

/** The name of the command members type. */
export const COMMAND_NAME = 'discorads';

/** The audience languages the command offers. */
export const LANGUAGES: readonly GuildLanguage[] = ['en', 'fr', 'es', 'de', 'it'];

/** Finds the audience language a raw value names, if any. */
export function languageFrom(value: string): GuildLanguage | undefined {
  return LANGUAGES.find((candidate) => candidate === value);
}

/** Names the topic menu shown for a language, so its answer can be told apart. */
export function topicsMenuId(language: GuildLanguage): string {
  return `${TOPICS_MENU_PREFIX}${language}`;
}

/** Tells whether a menu identifier is the one of a topic menu. */
export function isTopicsMenu(customId: string): boolean {
  return customId.startsWith(TOPICS_MENU_PREFIX);
}

/** Reads the language a topic menu was shown for. */
export function topicsMenuLanguage(customId: string): GuildLanguage | undefined {
  return languageFrom(customId.slice(TOPICS_MENU_PREFIX.length));
}

/** The `/discorads` command to register with Discord, restricted to members who manage the server. */
export const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody = {
  name: COMMAND_NAME,
  description: 'Sponsored messages on this server',
  description_localizations: { fr: 'Messages sponsorisés sur ce serveur' },
  default_member_permissions: MANAGE_SERVER_PERMISSION,
  contexts: [SERVER_CONTEXT],
  options: [
    {
      type: SUBCOMMAND,
      name: 'setup',
      description: 'Turn sponsored messages on for this server',
      description_localizations: { fr: 'Activer les messages sponsorisés sur ce serveur' },
      options: [
        {
          type: STRING_OPTION,
          name: 'language',
          description: 'Main language of this server',
          description_localizations: { fr: 'Langue principale de ce serveur' },
          required: true,
          choices: LANGUAGES.map((language) => ({
            name: LANGUAGE_NAMES[language],
            value: language,
          })),
        },
      ],
    },
    {
      type: SUBCOMMAND,
      name: 'status',
      description: 'Show whether sponsored messages are on',
      description_localizations: { fr: 'Voir si les messages sponsorisés sont activés' },
    },
    {
      type: SUBCOMMAND,
      name: 'disable',
      description: 'Turn sponsored messages off for this server',
      description_localizations: { fr: 'Désactiver les messages sponsorisés sur ce serveur' },
    },
  ],
};
