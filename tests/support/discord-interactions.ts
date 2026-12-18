import type {
  ChatInputCommandInteraction,
  RepliableInteraction,
  StringSelectMenuInteraction,
} from 'discord.js';

/** What a fake interaction recorded of the calls made on it. */
export interface Recorded {
  followUps: unknown[];
  replies: unknown[];
  deleted: string[];
}

/** The server as discord.js holds it in its cache. */
export interface CachedGuild {
  name: string;
  description: string | null;
  memberCount: number;
}

/** How a fake interaction differs from a member using a bot in a server text channel. */
export interface InteractionShape {
  guildId?: string | null;
  guild?: CachedGuild | null;
  guildLocale?: string;
  nsfw?: boolean;
  locale?: string;
  refuse?: boolean;
  deleteError?: DiscordError;
  deleteHangs?: boolean;
}

/** What discord.js throws when Discord refuses a call: the JSON error code and the HTTP status. */
export interface DiscordError {
  code: number;
  status: number;
}

/** The error discord.js throws for a Discord refusal. */
export function discordError({ code, status }: DiscordError): Error {
  return Object.assign(new Error('Discord refused the call'), { code, status });
}

const GUILD: CachedGuild = {
  name: 'Quiz Night',
  description: 'Trivia every Friday',
  memberCount: 1234,
};

function base(shape: InteractionShape, recorded: Recorded) {
  const guildId = shape.guildId === undefined ? 'guild_1' : shape.guildId;
  const answer = (bucket: unknown[]) => async (payload: unknown) => {
    if (shape.refuse) {
      throw new Error('Missing Access');
    }
    bucket.push(payload);
    return { id: 'message_1', channelId: 'channel_1' };
  };
  const deleteMessage = async (route: string) => {
    if (shape.deleteHangs) {
      return new Promise<never>(() => {});
    }
    if (shape.deleteError) {
      throw discordError(shape.deleteError);
    }
    recorded.deleted.push(route);
  };
  return {
    guildId,
    guild: shape.guild === undefined ? GUILD : shape.guild,
    guildLocale: shape.guildLocale ?? 'fr',
    locale: shape.locale ?? 'en-US',
    channel: { nsfw: shape.nsfw ?? false },
    inGuild: () => guildId !== null,
    isChatInputCommand: () => false,
    isStringSelectMenu: () => false,
    client: { rest: { delete: deleteMessage } },
    followUp: answer(recorded.followUps),
    reply: answer(recorded.replies),
  };
}

function emptyRecord(): Recorded {
  return { followUps: [], replies: [], deleted: [] };
}

/** A fake of an interaction the bot has already answered. */
export function answeredInteraction(shape: InteractionShape = {}) {
  const recorded = emptyRecord();
  const interaction = base(shape, recorded) as unknown as RepliableInteraction;
  return { interaction, recorded };
}

/** A fake of a member running a slash command. */
export function commandInteraction(
  commandName: string,
  subcommand: string,
  shape: InteractionShape = {},
) {
  const recorded = emptyRecord();
  const interaction = {
    ...base(shape, recorded),
    commandName,
    isChatInputCommand: () => true,
    options: { getSubcommand: () => subcommand },
  } as unknown as ChatInputCommandInteraction;
  return { interaction, recorded };
}

/** A fake of a member choosing a value in a select menu of the bot. */
export function selectInteraction(customId: string, shape: InteractionShape = {}) {
  const recorded = emptyRecord();
  const interaction = {
    ...base(shape, recorded),
    customId,
    isStringSelectMenu: () => true,
  } as unknown as StringSelectMenuInteraction;
  return { interaction, recorded };
}
