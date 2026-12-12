import type { ChatInputCommandInteraction, Interaction } from 'discord.js';
import { ok } from '../../core/result/result.js';
import type { DiscorAdsClient, Result } from '../../index.js';
import type { Card } from '../cards/card.interface.js';
import { CardRenderer } from '../cards/card.renderer.js';
import { deliveryFailed } from '../shared/delivery.js';
import { CommandCards } from './command.cards.js';
import {
  COMMAND_NAME,
  isTopicsMenu,
  languageFrom,
  topicsMenuLanguage,
} from './command.definition.js';
import { CommandService } from './command.service.js';
import { COMMAND_MESSAGES, commandLocale } from './locales/index.js';

/** Routes the interactions of the `/discorads` command to what they do, and answers with a card. */
export class CommandHandler {
  private readonly renderer = new CardRenderer();

  constructor(private readonly client: DiscorAdsClient) {}

  /** Answers the command and its topic picker; resolves to `false` for any other interaction. */
  async handle(interaction: Interaction): Promise<Result<boolean>> {
    try {
      if (!interaction.inGuild()) {
        return ok(false);
      }
      const service = this.serviceFor(interaction.guildId, interaction.locale);
      if (interaction.isChatInputCommand() && interaction.commandName === COMMAND_NAME) {
        await interaction.reply(this.renderer.reply(await this.run(service, interaction)));
        return ok(true);
      }
      if (interaction.isStringSelectMenu() && isTopicsMenu(interaction.customId)) {
        const language = topicsMenuLanguage(interaction.customId);
        if (!language) {
          return ok(false);
        }
        const card = await service.finishSetup(language, interaction.values);
        await interaction.update(this.renderer.update(card));
        return ok(true);
      }
      return ok(false);
    } catch (error) {
      return deliveryFailed('Discord refused the answer', error);
    }
  }

  private serviceFor(guildId: string, locale: string): CommandService {
    const cards = new CommandCards(COMMAND_MESSAGES[commandLocale(locale)]);
    return new CommandService(this.client, guildId, cards);
  }

  private run(service: CommandService, interaction: ChatInputCommandInteraction): Promise<Card> {
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'setup') {
      return service.startSetup(languageFrom(interaction.options.getString('language', true)));
    }
    if (subcommand === 'disable') {
      return service.turnOff();
    }
    return service.showStatus();
  }
}

/** Answers the `/discorads` command and its topic picker; resolves to `false` for any other interaction. */
export function handleInteraction(
  client: DiscorAdsClient,
  interaction: Interaction,
): Promise<Result<boolean>> {
  return new CommandHandler(client).handle(interaction);
}
