import type { ChatInputCommandInteraction } from 'discord.js';
import type { DiscorAdsClient, Guild, GuildClient, GuildLanguage, Tag } from '../../index.js';
import type { Card } from '../card.renderer.js';
import { languageFrom, topicsMenuId } from './command.definition.js';
import {
  type CardText,
  COMMAND_MESSAGES,
  type CommandMessages,
  commandLocale,
  LANGUAGE_NAMES,
} from './locales/index.js';

const ACTION_ROW = 1;
const STRING_SELECT = 3;
const MAX_SELECT_OPTIONS = 25;

/** The `/discorads` command on one server, answered with a card in the language of the member. */
export class ServerCommand {
  private readonly guild: GuildClient;
  private readonly messages: CommandMessages;

  constructor(
    private readonly client: DiscorAdsClient,
    guildId: string,
    locale: string,
  ) {
    this.guild = client.guild(guildId);
    this.messages = COMMAND_MESSAGES[commandLocale(locale)];
  }

  run(interaction: ChatInputCommandInteraction): Promise<Card> {
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === 'setup') {
      return this.startSetup(languageFrom(interaction.options.getString('language', true)));
    }
    if (subcommand === 'disable') {
      return this.turnOff();
    }
    return this.showStatus();
  }

  async finishSetup(language: GuildLanguage, tagIds: string[]): Promise<Card> {
    const enabled = await this.guild.enable({ language, tagIds });
    if (!enabled.success) {
      return this.failure();
    }
    return this.card(this.messages.enabled(LANGUAGE_NAMES[language], tagIds.length));
  }

  private async startSetup(language: GuildLanguage | undefined): Promise<Card> {
    const [tags, guild] = await Promise.all([this.client.tags(), this.guild.get()]);
    if (!language || !tags.success || tags.data.length === 0) {
      return this.failure();
    }
    if (guild.success) {
      return this.topicPicker(language, tags.data, guild.data.enabled ? guild.data : undefined);
    }
    if (guild.error.code !== 'NOT_FOUND') {
      return this.failure();
    }
    return this.topicPicker(language, tags.data, undefined);
  }

  private async showStatus(): Promise<Card> {
    const guild = await this.guild.get();
    if (guild.success && guild.data.enabled) {
      const { language, tagIds } = guild.data;
      return this.card(this.messages.statusOn(LANGUAGE_NAMES[language], tagIds.length));
    }
    if (guild.success || guild.error.code === 'NOT_FOUND') {
      return this.card(this.messages.statusOff);
    }
    return this.failure();
  }

  private async turnOff(): Promise<Card> {
    const disabled = await this.guild.disable();
    return disabled.success ? this.card(this.messages.disabled) : this.failure();
  }

  private topicPicker(language: GuildLanguage, tags: Tag[], current: Guild | undefined): Card {
    const options = tags.slice(0, MAX_SELECT_OPTIONS).map((tag) => ({
      label: tag.name,
      value: tag.id,
      default: current?.tagIds.includes(tag.id) ?? false,
    }));
    const text = current
      ? this.messages.alreadyOn(
          LANGUAGE_NAMES[current.language],
          current.tagIds.length,
          LANGUAGE_NAMES[language],
        )
      : this.messages.pickTopics(LANGUAGE_NAMES[language]);
    const menu = {
      type: STRING_SELECT,
      custom_id: topicsMenuId(language),
      placeholder: this.messages.topicsPlaceholder,
      min_values: 1,
      max_values: options.length,
      options,
    };
    return { ...this.card(text), controls: [{ type: ACTION_ROW, components: [menu] }] };
  }

  private failure(): Card {
    return { ...this.card(this.messages.failed), failed: true };
  }

  private card(text: CardText): Card {
    return { ...text, footer: this.messages.footer };
  }
}
