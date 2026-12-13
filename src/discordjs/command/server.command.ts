import type { ChatInputCommandInteraction } from 'discord.js';
import type { DiscorAdsClient, GuildClient } from '../../index.js';
import type { Card } from '../card.renderer.js';
import {
  type CardText,
  COMMAND_MESSAGES,
  type CommandMessages,
  commandLocale,
} from './locales/index.js';

function discordDate(isoDate: string): string {
  return `<t:${Math.floor(Date.parse(isoDate) / 1000)}:D>`;
}

/** The `/discorads` command on one server, answered with a card in the language of the member. */
export class ServerCommand {
  private readonly guild: GuildClient;
  private readonly messages: CommandMessages;

  constructor(client: DiscorAdsClient, guildId: string, locale: string) {
    this.guild = client.guild(guildId);
    this.messages = COMMAND_MESSAGES[commandLocale(locale)];
  }

  run(interaction: ChatInputCommandInteraction): Promise<Card> {
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'enable') {
      return this.turnOn();
    }
    if (subcommand === 'disable') {
      return this.turnOff();
    }
    return this.showStatus();
  }

  private async showStatus(): Promise<Card> {
    const guild = await this.guild.get();
    if (!guild.success) {
      return this.failure();
    }
    const { enabled, disabledAt } = guild.data;
    if (enabled) {
      return this.card(this.messages.statusOn);
    }
    return this.card(this.messages.statusOff(disabledAt && discordDate(disabledAt)));
  }

  private async turnOn(): Promise<Card> {
    const enabled = await this.guild.enable();
    return enabled.success ? this.card(this.messages.enabled) : this.failure();
  }

  private async turnOff(): Promise<Card> {
    const disabled = await this.guild.disable();
    return disabled.success ? this.card(this.messages.disabled) : this.failure();
  }

  private failure(): Card {
    return { ...this.card(this.messages.failed), failed: true };
  }

  private card(text: CardText): Card {
    return { ...text, footer: this.messages.footer };
  }
}
