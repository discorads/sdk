import type { ChatInputCommandInteraction, Interaction } from 'discord.js';
import { ok } from '../../core/result.js';
import type { DiscorAdsClient, Result } from '../../index.js';
import { deliveryFailed } from '../delivery.js';
import { COMMAND_MESSAGES, commandLocale } from '../locales/index.js';
import { type Card, cardReply, cardUpdate } from '../views/card.js';
import { type CommandContext, finishSetup, showStatus, startSetup, turnOff } from './actions.js';
import { COMMAND_NAME, isTopicsMenu, languageFrom, topicsMenuLanguage } from './definition.js';

function commandCard(
  context: CommandContext,
  interaction: ChatInputCommandInteraction,
): Promise<Card> {
  const subcommand = interaction.options.getSubcommand();
  if (subcommand === 'setup') {
    return startSetup(context, languageFrom(interaction.options.getString('language', true)));
  }
  if (subcommand === 'disable') {
    return turnOff(context);
  }
  return showStatus(context);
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
    const context: CommandContext = {
      client,
      guildId: interaction.guildId,
      messages: COMMAND_MESSAGES[commandLocale(interaction.locale)],
    };
    if (interaction.isChatInputCommand() && interaction.commandName === COMMAND_NAME) {
      await interaction.reply(cardReply(await commandCard(context, interaction)));
      return ok(true);
    }
    if (interaction.isStringSelectMenu() && isTopicsMenu(interaction.customId)) {
      const language = topicsMenuLanguage(interaction.customId);
      if (!language) {
        return ok(false);
      }
      await interaction.update(
        cardUpdate(await finishSetup(context, language, interaction.values)),
      );
      return ok(true);
    }
    return ok(false);
  } catch (error) {
    return deliveryFailed('Discord refused the answer', error);
  }
}
