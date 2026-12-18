import type { RESTPostAPIChatInputApplicationCommandsJSONBody } from 'discord.js';

const MANAGE_SERVER_PERMISSION = '32';
const SERVER_CONTEXT = 0;
const SERVER_INSTALL = 0;
const SUBCOMMAND = 1;

/** The name of the command members type. */
export const COMMAND_NAME = 'discorads';

/** The `/discorads` command to register with Discord, restricted to members who manage the server. */
export const discoradsCommand: RESTPostAPIChatInputApplicationCommandsJSONBody = {
  name: COMMAND_NAME,
  description: 'Sponsored messages on this server',
  description_localizations: { fr: 'Messages sponsorisés sur ce serveur' },
  default_member_permissions: MANAGE_SERVER_PERMISSION,
  contexts: [SERVER_CONTEXT],
  integration_types: [SERVER_INSTALL],
  options: [
    {
      type: SUBCOMMAND,
      name: 'status',
      description: 'Show whether sponsored messages are on',
      description_localizations: { fr: 'Voir si les messages sponsorisés sont activés' },
    },
    {
      type: SUBCOMMAND,
      name: 'enable',
      description: 'Turn sponsored messages back on for this server',
      description_localizations: { fr: 'Réactiver les messages sponsorisés sur ce serveur' },
    },
    {
      type: SUBCOMMAND,
      name: 'disable',
      description: 'Turn sponsored messages off for this server',
      description_localizations: { fr: 'Désactiver les messages sponsorisés sur ce serveur' },
    },
  ],
};
