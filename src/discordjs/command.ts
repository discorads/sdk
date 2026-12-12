import type {
  ChatInputCommandInteraction,
  Interaction,
  InteractionReplyOptions,
  InteractionUpdateOptions,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  StringSelectMenuInteraction,
} from 'discord.js';
import type { DiscorAdsClient } from '../client.js';
import { fail, ok, type Result } from '../result.js';
import type { GuildLanguage, Tag } from '../types.js';
import { COMMAND_MESSAGES, type CommandMessages, commandLocale } from './messages.js';

const COMMAND_NAME = 'discorads';
const TOPICS_PREFIX = 'discorads:topics:';
const LANGUAGES: readonly GuildLanguage[] = ['en', 'fr', 'es', 'de', 'it'];
const LANGUAGE_NAMES: Record<GuildLanguage, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
  it: 'Italiano',
};
const MANAGE_SERVER_PERMISSION = '32';
const SERVER_CONTEXT = 0;
const SUBCOMMAND = 1;
const STRING_OPTION = 3;
const ACTION_ROW = 1;
const STRING_SELECT = 3;
const EPHEMERAL = 64;
const MAX_SELECT_OPTIONS = 25;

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

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function privately(content: string): InteractionReplyOptions {
  return { content, flags: EPHEMERAL };
}

function topicPicker(
  language: GuildLanguage,
  tags: Tag[],
  messages: CommandMessages,
): InteractionReplyOptions {
  const options = tags.slice(0, MAX_SELECT_OPTIONS).map((tag) => ({
    label: tag.name,
    value: tag.id,
  }));
  return {
    content: messages.pickTopics,
    flags: EPHEMERAL,
    components: [
      {
        type: ACTION_ROW,
        components: [
          {
            type: STRING_SELECT,
            custom_id: `${TOPICS_PREFIX}${language}`,
            placeholder: messages.topicsPlaceholder,
            min_values: 1,
            max_values: options.length,
            options,
          },
        ],
      },
    ],
  };
}

async function setupReply(
  client: DiscorAdsClient,
  interaction: ChatInputCommandInteraction,
  messages: CommandMessages,
): Promise<InteractionReplyOptions> {
  const language = LANGUAGES.find(
    (candidate) => candidate === interaction.options.getString('language', true),
  );
  const tags = await client.tags();
  if (!language || !tags.success || tags.data.length === 0) {
    return privately(messages.failed);
  }
  return topicPicker(language, tags.data, messages);
}

async function statusReply(
  client: DiscorAdsClient,
  guildId: string,
  messages: CommandMessages,
): Promise<InteractionReplyOptions> {
  const guild = await client.guild(guildId).get();
  if (guild.success && guild.data.enabled) {
    return privately(messages.statusOn(guild.data.language, guild.data.tagIds.length));
  }
  if (guild.success || guild.error.code === 'NOT_FOUND') {
    return privately(messages.statusOff);
  }
  return privately(messages.failed);
}

async function disableReply(
  client: DiscorAdsClient,
  guildId: string,
  messages: CommandMessages,
): Promise<InteractionReplyOptions> {
  const disabled = await client.guild(guildId).disable();
  return privately(disabled.success ? messages.disabled : messages.failed);
}

async function commandReply(
  client: DiscorAdsClient,
  interaction: ChatInputCommandInteraction,
  guildId: string,
): Promise<InteractionReplyOptions> {
  const messages = COMMAND_MESSAGES[commandLocale(interaction.locale)];
  const subcommand = interaction.options.getSubcommand();
  if (subcommand === 'setup') {
    return setupReply(client, interaction, messages);
  }
  if (subcommand === 'disable') {
    return disableReply(client, guildId, messages);
  }
  return statusReply(client, guildId, messages);
}

async function topicsUpdate(
  client: DiscorAdsClient,
  interaction: StringSelectMenuInteraction,
  guildId: string,
  language: GuildLanguage,
): Promise<InteractionUpdateOptions> {
  const messages = COMMAND_MESSAGES[commandLocale(interaction.locale)];
  const enabled = await client.guild(guildId).enable({ language, tagIds: interaction.values });
  return { content: enabled.success ? messages.enabled : messages.failed, components: [] };
}

/** Answers the `/discorads` command and its topic picker; resolves to `false` for any other interaction. */
export async function handleInteraction(
  client: DiscorAdsClient,
  interaction: Interaction,
): Promise<Result<boolean>> {
  try {
    if (!interaction.inGuild()) {
      return ok(false);
    }
    if (interaction.isChatInputCommand() && interaction.commandName === COMMAND_NAME) {
      await interaction.reply(await commandReply(client, interaction, interaction.guildId));
      return ok(true);
    }
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith(TOPICS_PREFIX)) {
      const language = LANGUAGES.find(
        (candidate) => candidate === interaction.customId.slice(TOPICS_PREFIX.length),
      );
      if (!language) {
        return ok(false);
      }
      await interaction.update(
        await topicsUpdate(client, interaction, interaction.guildId, language),
      );
      return ok(true);
    }
    return ok(false);
  } catch (error) {
    return fail('DELIVERY_FAILED', `Discord refused the answer: ${describe(error)}`);
  }
}
