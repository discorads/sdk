import type {
  ChatInputCommandInteraction,
  Interaction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
  StringSelectMenuInteraction,
} from 'discord.js';
import type { DiscorAdsClient } from '../client.js';
import { fail, ok, type Result } from '../result.js';
import type { Guild, GuildLanguage, Tag } from '../types.js';
import { type Card, cardReply, cardUpdate } from './card.js';
import {
  type CardText,
  COMMAND_MESSAGES,
  type CommandMessages,
  commandLocale,
  LANGUAGE_NAMES,
} from './messages.js';

const COMMAND_NAME = 'discorads';
const TOPICS_PREFIX = 'discorads:topics:';
const LANGUAGES: readonly GuildLanguage[] = ['en', 'fr', 'es', 'de', 'it'];
const MANAGE_SERVER_PERMISSION = '32';
const SERVER_CONTEXT = 0;
const SUBCOMMAND = 1;
const STRING_OPTION = 3;
const ACTION_ROW = 1;
const STRING_SELECT = 3;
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

function card(text: CardText, messages: CommandMessages): Card {
  return { ...text, footer: messages.footer };
}

function failure(messages: CommandMessages): Card {
  return { ...card(messages.failed, messages), failed: true };
}

function topicPicker(
  language: GuildLanguage,
  tags: Tag[],
  current: Guild | undefined,
  messages: CommandMessages,
): Card {
  const options = tags.slice(0, MAX_SELECT_OPTIONS).map((tag) => ({
    label: tag.name,
    value: tag.id,
    default: current?.tagIds.includes(tag.id) ?? false,
  }));
  const text = current
    ? messages.alreadyOn(
        LANGUAGE_NAMES[current.language],
        current.tagIds.length,
        LANGUAGE_NAMES[language],
      )
    : messages.pickTopics(LANGUAGE_NAMES[language]);
  return {
    ...card(text, messages),
    controls: [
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

async function setupCard(
  client: DiscorAdsClient,
  interaction: ChatInputCommandInteraction,
  guildId: string,
  messages: CommandMessages,
): Promise<Card> {
  const language = LANGUAGES.find(
    (candidate) => candidate === interaction.options.getString('language', true),
  );
  const [tags, guild] = await Promise.all([client.tags(), client.guild(guildId).get()]);
  if (!language || !tags.success || tags.data.length === 0) {
    return failure(messages);
  }
  if (guild.success) {
    return topicPicker(language, tags.data, guild.data.enabled ? guild.data : undefined, messages);
  }
  if (guild.error.code !== 'NOT_FOUND') {
    return failure(messages);
  }
  return topicPicker(language, tags.data, undefined, messages);
}

async function statusCard(
  client: DiscorAdsClient,
  guildId: string,
  messages: CommandMessages,
): Promise<Card> {
  const guild = await client.guild(guildId).get();
  if (guild.success && guild.data.enabled) {
    return card(
      messages.statusOn(LANGUAGE_NAMES[guild.data.language], guild.data.tagIds.length),
      messages,
    );
  }
  if (guild.success || guild.error.code === 'NOT_FOUND') {
    return card(messages.statusOff, messages);
  }
  return failure(messages);
}

async function disableCard(
  client: DiscorAdsClient,
  guildId: string,
  messages: CommandMessages,
): Promise<Card> {
  const disabled = await client.guild(guildId).disable();
  return disabled.success ? card(messages.disabled, messages) : failure(messages);
}

async function commandCard(
  client: DiscorAdsClient,
  interaction: ChatInputCommandInteraction,
  guildId: string,
): Promise<Card> {
  const messages = COMMAND_MESSAGES[commandLocale(interaction.locale)];
  const subcommand = interaction.options.getSubcommand();
  if (subcommand === 'setup') {
    return setupCard(client, interaction, guildId, messages);
  }
  if (subcommand === 'disable') {
    return disableCard(client, guildId, messages);
  }
  return statusCard(client, guildId, messages);
}

async function topicsCard(
  client: DiscorAdsClient,
  interaction: StringSelectMenuInteraction,
  guildId: string,
  language: GuildLanguage,
): Promise<Card> {
  const messages = COMMAND_MESSAGES[commandLocale(interaction.locale)];
  const enabled = await client.guild(guildId).enable({ language, tagIds: interaction.values });
  if (!enabled.success) {
    return failure(messages);
  }
  return card(messages.enabled(LANGUAGE_NAMES[language], interaction.values.length), messages);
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
      await interaction.reply(
        cardReply(await commandCard(client, interaction, interaction.guildId)),
      );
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
        cardUpdate(await topicsCard(client, interaction, interaction.guildId, language)),
      );
      return ok(true);
    }
    return ok(false);
  } catch (error) {
    return fail('DELIVERY_FAILED', `Discord refused the answer: ${describe(error)}`);
  }
}
