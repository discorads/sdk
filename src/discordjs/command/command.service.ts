import type { DiscorAdsClient, GuildClient, GuildLanguage } from '../../index.js';
import type { Card } from '../cards/card.interface.js';
import type { CommandCards } from './command.cards.js';
import { topicsMenuId } from './command.definition.js';

/** What each subcommand does for one server, answered as a card. */
export class CommandService {
  private readonly guild: GuildClient;

  constructor(
    private readonly client: DiscorAdsClient,
    guildId: string,
    private readonly cards: CommandCards,
  ) {
    this.guild = client.guild(guildId);
  }

  /** Starts the setup: offers the topics, with the current ones selected when ads are already on. */
  async startSetup(language: GuildLanguage | undefined): Promise<Card> {
    const [tags, guild] = await Promise.all([this.client.tags(), this.guild.get()]);
    if (!language || !tags.success || tags.data.length === 0) {
      return this.cards.failure();
    }
    const picker = { menuId: topicsMenuId(language), language, tags: tags.data };
    if (guild.success) {
      return this.cards.topicPicker({
        ...picker,
        current: guild.data.enabled ? guild.data : undefined,
      });
    }
    if (guild.error.code !== 'NOT_FOUND') {
      return this.cards.failure();
    }
    return this.cards.topicPicker({ ...picker, current: undefined });
  }

  /** Finishes the setup: turns ads on with the picked topics. */
  async finishSetup(language: GuildLanguage, tagIds: string[]): Promise<Card> {
    const enabled = await this.guild.enable({ language, tagIds });
    return enabled.success ? this.cards.enabled(language, tagIds.length) : this.cards.failure();
  }

  /** Tells whether ads are on for the server. */
  async showStatus(): Promise<Card> {
    const guild = await this.guild.get();
    if (guild.success && guild.data.enabled) {
      return this.cards.statusOn(guild.data);
    }
    if (guild.success || guild.error.code === 'NOT_FOUND') {
      return this.cards.statusOff();
    }
    return this.cards.failure();
  }

  /** Turns ads off for the server. */
  async turnOff(): Promise<Card> {
    const disabled = await this.guild.disable();
    return disabled.success ? this.cards.disabled() : this.cards.failure();
  }
}
