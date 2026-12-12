import type { Guild, GuildLanguage, Tag } from '../../index.js';
import { type CardText, type CommandMessages, LANGUAGE_NAMES } from '../locales/index.js';
import type { Card } from './card.js';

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

/** A card that shows a text of the command. */
export function textCard(text: CardText, messages: CommandMessages): Card {
  return { ...text, footer: messages.footer };
}

/** The card shown when DiscorAds could not be reached. */
export function failureCard(messages: CommandMessages): Card {
  return { ...textCard(messages.failed, messages), failed: true };
}

/** The card that lets a member pick the topics of the server. */
export function topicPickerCard(
  { menuId, language, tags, current }: TopicPicker,
  messages: CommandMessages,
): Card {
  const options = tags.slice(0, MAX_SELECT_OPTIONS).map((tag) => ({
    label: tag.name,
    value: tag.id,
    default: current?.tagIds.includes(tag.id) ?? false,
  }));
  const text = current
    ? messages.alreadyOn(
        LANGUAGE_NAMES[current.language],
        current.tagIds.length,
        LANGUAGE_NAMES[language],
      )
    : messages.pickTopics(LANGUAGE_NAMES[language]);
  return {
    ...textCard(text, messages),
    controls: [
      {
        type: ACTION_ROW,
        components: [
          {
            type: STRING_SELECT,
            custom_id: menuId,
            placeholder: messages.topicsPlaceholder,
            min_values: 1,
            max_values: options.length,
            options,
          },
        ],
      },
    ],
  };
}
