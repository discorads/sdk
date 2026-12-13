import type { Interaction } from 'discord.js';
import { failFrom, ok } from '../../core/result.js';
import type { DiscorAdsClient, Result } from '../../index.js';
import { cardReply, cardUpdate } from '../card.renderer.js';
import { COMMAND_NAME, isTopicsMenu, topicsMenuLanguage } from './command.definition.js';
import { ServerCommand } from './server.command.js';

/** Answers the `/discorads` command and its topic picker; `false` for any other interaction. */
export async function handleInteraction(
  client: DiscorAdsClient,
  interaction: Interaction,
): Promise<Result<boolean>> {
  try {
    if (!interaction.inGuild()) {
      return ok(false);
    }
    const command = () => new ServerCommand(client, interaction.guildId, interaction.locale);
    if (interaction.isChatInputCommand() && interaction.commandName === COMMAND_NAME) {
      await interaction.reply(cardReply(await command().run(interaction)));
      return ok(true);
    }
    if (interaction.isStringSelectMenu() && isTopicsMenu(interaction.customId)) {
      const language = topicsMenuLanguage(interaction.customId);
      if (!language) {
        return ok(false);
      }
      const card = await command().finishSetup(language, interaction.values);
      await interaction.update(cardUpdate(card));
      return ok(true);
    }
    return ok(false);
  } catch (error) {
    return failFrom('DELIVERY_FAILED', 'Discord refused the answer', error);
  }
}
