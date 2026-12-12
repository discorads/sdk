import type {
  APIMessageTopLevelComponent,
  InteractionReplyOptions,
  InteractionUpdateOptions,
} from 'discord.js';
import type { Card } from './card.interface.js';

const CONTAINER = 17;
const SECTION = 9;
const TEXT = 10;
const THUMBNAIL = 11;
const SEPARATOR = 14;
const EPHEMERAL = 64;
const COMPONENTS_V2 = 32768;
const BRAND_COLOR = 0x815cf0;
const ERROR_COLOR = 0xca2121;
const LOGO_URL = 'https://discorads.com/img/icon.png';

/** Renders DiscorAds cards as Discord Components V2 messages. */
export class CardRenderer {
  /** Builds a private reply that shows a card. */
  reply(card: Card): InteractionReplyOptions {
    return { flags: EPHEMERAL | COMPONENTS_V2, components: this.components(card) };
  }

  /** Builds the replacement of a card already on screen. */
  update(card: Card): InteractionUpdateOptions {
    return { flags: COMPONENTS_V2, components: this.components(card) };
  }

  private components(card: Card): APIMessageTopLevelComponent[] {
    return [
      {
        type: CONTAINER,
        accent_color: card.failed ? ERROR_COLOR : BRAND_COLOR,
        components: [
          {
            type: SECTION,
            components: [
              { type: TEXT, content: `### ${card.title}` },
              { type: TEXT, content: card.body },
            ],
            accessory: { type: THUMBNAIL, media: { url: LOGO_URL }, description: 'DiscorAds' },
          },
          ...(card.controls ?? []),
          { type: SEPARATOR },
          { type: TEXT, content: `-# ${card.footer}` },
        ],
      },
    ];
  }
}
