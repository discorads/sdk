import type {
  ChatInputCommandInteraction,
  RepliableInteraction,
  StringSelectMenuInteraction,
} from 'discord.js';

/** What a fake interaction recorded of the calls made on it. */
export interface Recorded {
  followUps: unknown[];
  replies: unknown[];
  updates: unknown[];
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
  return {
    guildId,
    guild: shape.guild === undefined ? GUILD : shape.guild,
    guildLocale: shape.guildLocale ?? 'fr',
    locale: shape.locale ?? 'en-US',
    channel: { nsfw: shape.nsfw ?? false },
    inGuild: () => guildId !== null,
    isChatInputCommand: () => false,
    isStringSelectMenu: () => false,
    followUp: answer(recorded.followUps),
    reply: answer(recorded.replies),
    update: answer(recorded.updates),
  };
}

function emptyRecord(): Recorded {
  return { followUps: [], replies: [], updates: [] };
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
  language: string | null,
  shape: InteractionShape = {},
) {
  const recorded = emptyRecord();
  const interaction = {
    ...base(shape, recorded),
    commandName,
    isChatInputCommand: () => true,
    options: { getSubcommand: () => subcommand, getString: () => language },
  } as unknown as ChatInputCommandInteraction;
  return { interaction, recorded };
}

/** A fake of a member choosing values in a select menu. */
export function selectInteraction(
  customId: string,
  values: string[],
  shape: InteractionShape = {},
) {
  const recorded = emptyRecord();
  const interaction = {
    ...base(shape, recorded),
    customId,
    values,
    isStringSelectMenu: () => true,
  } as unknown as StringSelectMenuInteraction;
  return { interaction, recorded };
}
