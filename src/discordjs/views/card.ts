import type {
  APIComponentInContainer,
  APIMessageTopLevelComponent,
  InteractionReplyOptions,
  InteractionUpdateOptions,
} from 'discord.js';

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

/** What a DiscorAds card says, and the controls it carries. */
export interface Card {
  title: string;
  body: string;
  footer: string;
  failed?: boolean;
  controls?: APIComponentInContainer[];
}

function cardComponents(card: Card): APIMessageTopLevelComponent[] {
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

/** Builds a private reply that shows a DiscorAds card. */
export function cardReply(card: Card): InteractionReplyOptions {
  return { flags: EPHEMERAL | COMPONENTS_V2, components: cardComponents(card) };
}

/** Builds the replacement of a DiscorAds card already on screen. */
export function cardUpdate(card: Card): InteractionUpdateOptions {
  return { flags: COMPONENTS_V2, components: cardComponents(card) };
}
