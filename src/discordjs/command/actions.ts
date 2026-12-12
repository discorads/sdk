import type { DiscorAdsClient, GuildLanguage } from '../../index.js';
import { type CommandMessages, LANGUAGE_NAMES } from '../locales/index.js';
import type { Card } from '../views/card.js';
import { failureCard, textCard, topicPickerCard } from '../views/command-cards.js';
import { topicsMenuId } from './definition.js';

/** What every action of the command works with. */
export interface CommandContext {
  client: DiscorAdsClient;
  guildId: string;
  messages: CommandMessages;
}

/** Starts the setup: offers the topics, with the current ones selected when ads are already on. */
export async function startSetup(
  { client, guildId, messages }: CommandContext,
  language: GuildLanguage | undefined,
): Promise<Card> {
  const [tags, guild] = await Promise.all([client.tags(), client.guild(guildId).get()]);
  if (!language || !tags.success || tags.data.length === 0) {
    return failureCard(messages);
  }
  const picker = { menuId: topicsMenuId(language), language, tags: tags.data };
  if (guild.success) {
    return topicPickerCard(
      { ...picker, current: guild.data.enabled ? guild.data : undefined },
      messages,
    );
  }
  if (guild.error.code !== 'NOT_FOUND') {
    return failureCard(messages);
  }
  return topicPickerCard({ ...picker, current: undefined }, messages);
}

/** Finishes the setup: turns ads on with the picked topics. */
export async function finishSetup(
  { client, guildId, messages }: CommandContext,
  language: GuildLanguage,
  tagIds: string[],
): Promise<Card> {
  const enabled = await client.guild(guildId).enable({ language, tagIds });
  if (!enabled.success) {
    return failureCard(messages);
  }
  return textCard(messages.enabled(LANGUAGE_NAMES[language], tagIds.length), messages);
}

/** Tells whether ads are on for the server. */
export async function showStatus({ client, guildId, messages }: CommandContext): Promise<Card> {
  const guild = await client.guild(guildId).get();
  if (guild.success && guild.data.enabled) {
    return textCard(
      messages.statusOn(LANGUAGE_NAMES[guild.data.language], guild.data.tagIds.length),
      messages,
    );
  }
  if (guild.success || guild.error.code === 'NOT_FOUND') {
    return textCard(messages.statusOff, messages);
  }
  return failureCard(messages);
}

/** Turns ads off for the server. */
export async function turnOff({ client, guildId, messages }: CommandContext): Promise<Card> {
  const disabled = await client.guild(guildId).disable();
  return disabled.success ? textCard(messages.disabled, messages) : failureCard(messages);
}
