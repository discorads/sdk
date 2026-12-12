import type { Guild, GuildLanguage, Tag } from '../../index.js';
import type { Card } from '../cards/card.interface.js';
import { type CardText, type CommandMessages, LANGUAGE_NAMES } from './locales/index.js';

const ACTION_ROW = 1;
const STRING_SELECT = 3;
const MAX_SELECT_OPTIONS = 25;

/** What the topic picker shows: the menu to answer, the topics, and the current settings if any. */
export interface TopicPicker {
  menuId: string;
  language: GuildLanguage;
  tags: Tag[];
  current: Guild | undefined;
}

/** Builds the cards of the command in the language of the member. */
export class CommandCards {
  constructor(private readonly messages: CommandMessages) {}

  /** The card shown once ads are on. */
  enabled(language: GuildLanguage, topics: number): Card {
    return this.text(this.messages.enabled(LANGUAGE_NAMES[language], topics));
  }

  /** The card shown once ads are off. */
  disabled(): Card {
    return this.text(this.messages.disabled);
  }

  /** The card that tells ads are on. */
  statusOn(guild: Guild): Card {
    return this.text(this.messages.statusOn(LANGUAGE_NAMES[guild.language], guild.tagIds.length));
  }

  /** The card that tells ads are off. */
  statusOff(): Card {
    return this.text(this.messages.statusOff);
  }

  /** The card shown when DiscorAds could not be reached. */
  failure(): Card {
    return { ...this.text(this.messages.failed), failed: true };
  }

  /** The card that lets a member pick the topics of the server. */
  topicPicker({ menuId, language, tags, current }: TopicPicker): Card {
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
    return {
      ...this.text(text),
      controls: [
        {
          type: ACTION_ROW,
          components: [
            {
              type: STRING_SELECT,
              custom_id: menuId,
              placeholder: this.messages.topicsPlaceholder,
              min_values: 1,
              max_values: options.length,
              options,
            },
          ],
        },
      ],
    };
  }

  private text(text: CardText): Card {
    return { ...text, footer: this.messages.footer };
  }
}
