import type { ChatInputCommandInteraction } from 'discord.js';
import type { DiscorAdsClient, Guilds } from '../../index.js';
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
  private readonly guilds: Guilds;
  private readonly messages: CommandMessages;

  constructor(
    client: DiscorAdsClient,
    private readonly guildId: string,
    locale: string,
  ) {
    this.guilds = client.guilds;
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
    const guild = await this.guilds.get(this.guildId);
    if (!guild.success) {
      return this.failure();
    }
    const { disabledAt } = guild.data;
    if (!disabledAt) {
      return this.card(this.messages.statusOn);
    }
    return this.card(this.messages.statusOff(discordDate(disabledAt)));
  }

  private async turnOn(): Promise<Card> {
    const enabled = await this.guilds.enable(this.guildId);
    return enabled.success ? this.card(this.messages.enabled) : this.failure();
  }

  private async turnOff(): Promise<Card> {
    const disabled = await this.guilds.disable(this.guildId);
    return disabled.success ? this.card(this.messages.disabled) : this.failure();
  }

  private failure(): Card {
    return { ...this.card(this.messages.failed), failed: true };
  }

  private card(text: CardText): Card {
    return { ...text, footer: this.messages.footer };
  }
}
