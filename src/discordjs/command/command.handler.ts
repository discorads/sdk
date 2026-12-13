import type { Interaction } from 'discord.js';
import { failFrom, ok } from '../../core/result.js';
import type { DiscorAdsClient, Result } from '../../index.js';
import { cardReply } from '../card.renderer.js';
import { COMMAND_NAME } from './command.definition.js';
import { ServerCommand } from './server.command.js';

/** Answers the `/discorads` command; `false` for any other interaction. */
export async function handleInteraction(
  client: DiscorAdsClient,
  interaction: Interaction,
): Promise<Result<boolean>> {
  try {
    if (!interaction.inGuild()) {
      return ok(false);
    }
    if (interaction.isChatInputCommand() && interaction.commandName === COMMAND_NAME) {
      const command = new ServerCommand(client, interaction.guildId, interaction.locale);
      await interaction.reply(cardReply(await command.run(interaction)));
      return ok(true);
    }
    return ok(false);
  } catch (error) {
    return failFrom('DELIVERY_FAILED', 'Discord refused the answer', error);
  }
}
