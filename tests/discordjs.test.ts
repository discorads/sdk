import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { discoradsCommand, handleInteraction, sendAd } from '../src/discordjs/index.js';
import { DiscorAdsClient } from '../src/index.js';
import { type ApiServer, type ReceivedRequest, type Reply, startApiServer } from './api-server.js';
import {
  answeredInteraction,
  commandInteraction,
  selectInteraction,
} from './discord-interactions.js';

const AD = {
  id: 'ad_1',
  sandbox: false,
  message: { embeds: [{ title: 'Try Acme' }], components: [] },
};
const TAGS = [
  { id: 'tag_gaming', name: 'Gaming' },
  { id: 'tag_music', name: 'Music' },
];

interface ShownCard {
  flags: number;
  color: number;
  logo: string;
  texts: string[];
  menu: Record<string, unknown> | undefined;
}

function shownCard(payload: unknown): ShownCard {
  const { flags, components } = payload as {
    flags: number;
    components: [{ accent_color: number; components: Record<string, unknown>[] }];
  };
  const [container] = components;
  const [section, ...rest] = container.components as [
    { components: { content: string }[]; accessory: { media: { url: string } } },
    ...{ type: number; content?: string; components?: Record<string, unknown>[] }[],
  ];
  return {
    flags,
    color: container.accent_color,
    logo: section.accessory.media.url,
    texts: [
      ...section.components.map((text) => text.content),
      ...rest.flatMap((component) => (component.content ? [component.content] : [])),
    ],
    menu: rest.find((component) => component.type === 1)?.components?.[0],
  };
}

function setupApi(guildReply: Reply): (request: ReceivedRequest) => Reply {
  return (request) => (request.path.endsWith('/tags') ? { body: { data: TAGS } } : guildReply);
}

const PRIVATE_CARD = 64 | 32768;
const BRAND = 0x815cf0;
const ERROR = 0xca2121;

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
});

describe('sending an ad after an interaction', () => {
  test('posts the ad as a follow-up and confirms where it went', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toEqual({
      success: true,
      data: { messageId: 'message_1', channelId: 'channel_1' },
    });
    expect(recorded.followUps).toEqual([AD.message]);
    expect(api.requests.map((request) => [request.path, request.body])).toEqual([
      ['/sdk/v1/guilds/guild_1/ads', {}],
      ['/sdk/v1/ads/ad_1/delivered', { messageId: 'message_1', channelId: 'channel_1' }],
    ]);
  });

  test('posts nothing when there is no ad', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL' } }));
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'NO_FILL' } });
    expect(recorded.followUps).toEqual([]);
  });

  test('asks for nothing outside a server', async () => {
    const { interaction } = answeredInteraction({ guildId: null });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toEqual([]);
  });

  test('asks for nothing in an age-restricted channel', async () => {
    const { interaction } = answeredInteraction({ nsfw: true });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toEqual([]);
  });

  test('reports a message Discord refused, without confirming it', async () => {
    api.reply(() => ({ body: { ad: AD } }));
    const { interaction } = answeredInteraction({ refuse: true });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'DELIVERY_FAILED' } });
    expect(api.requests.map((request) => request.path)).toEqual(['/sdk/v1/guilds/guild_1/ads']);
  });

  test('reports a confirmation the API refused', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 404 },
    );
    const { interaction } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
  });
});

describe('the discorads command', () => {
  test('is reserved to members who manage the server and to servers', () => {
    expect(discoradsCommand).toMatchObject({
      name: 'discorads',
      default_member_permissions: '32',
      contexts: [0],
    });
    expect(discoradsCommand.options?.map((option) => option.name)).toEqual([
      'setup',
      'status',
      'disable',
    ]);
  });

  test('setup shows a private DiscorAds card with the topics to pick', async () => {
    api.reply(setupApi({ status: 404 }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'fr');

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(recorded.replies).toHaveLength(1);
    expect(recorded.replies[0]).not.toHaveProperty('content');
    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: BRAND,
      logo: 'https://discorads.com/img/icon.png',
      texts: [
        '### Set up sponsored messages',
        '**Language:** Français\nPick the topics that describe this server. Sponsored messages are matched on them, never on your members.',
        '-# DiscorAds · Sponsored messages for Discord bots',
      ],
      menu: {
        type: 3,
        custom_id: 'discorads:topics:fr',
        placeholder: 'Topics of this server',
        min_values: 1,
        max_values: 2,
        options: [
          { label: 'Gaming', value: 'tag_gaming', default: false },
          { label: 'Music', value: 'tag_music', default: false },
        ],
      },
    });
  });

  test('setup on a server where ads are on says so and selects its topics', async () => {
    api.reply(
      setupApi({
        body: { guildId: 'guild_1', enabled: true, language: 'en', tagIds: ['tag_music'] },
      }),
    );
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'fr');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({
      color: BRAND,
      texts: [
        '### Sponsored messages are already on',
        '**Language:** English\n**Topics picked:** 1\nYour topics are selected below. Change them to update this server; its language will be set to Français.',
        expect.any(String),
      ],
      menu: {
        custom_id: 'discorads:topics:fr',
        options: [
          { label: 'Gaming', value: 'tag_gaming', default: false },
          { label: 'Music', value: 'tag_music', default: true },
        ],
      },
    });
  });

  test('setup on a server where ads were turned off starts from scratch', async () => {
    api.reply(
      setupApi({
        body: { guildId: 'guild_1', enabled: false, language: 'en', tagIds: ['tag_music'] },
      }),
    );
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({
      texts: ['### Set up sponsored messages', expect.any(String), expect.any(String)],
      menu: { options: [{ default: false }, { default: false }] },
    });
  });

  test('setup shows an error card when the state of the server cannot be read', async () => {
    api.reply(setupApi({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR, menu: undefined });
  });

  test('setup offers at most the 25 topics a Discord menu can hold', async () => {
    const many = Array.from({ length: 30 }, (_, index) => ({
      id: `tag_${index}`,
      name: `Topic ${index}`,
    }));
    api.reply((request) =>
      request.path.endsWith('/tags') ? { body: { data: many } } : { status: 404 },
    );
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0]).menu).toMatchObject({ max_values: 25 });
  });

  test('setup shows an error card when the topics cannot be loaded', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(shownCard(recorded.replies[0])).toMatchObject({
      flags: PRIVATE_CARD,
      color: ERROR,
      texts: [
        '### DiscorAds could not be reached',
        'Nothing was changed. Try again in a moment.',
        '-# DiscorAds · Sponsored messages for Discord bots',
      ],
      menu: undefined,
    });
  });

  test('setup shows an error card when DiscorAds lists no topic', async () => {
    api.reply((request) =>
      request.path.endsWith('/tags') ? { body: { data: [] } } : { status: 404 },
    );
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR, menu: undefined });
  });

  test('a topic menu that names an unknown language is left alone', async () => {
    const { interaction, recorded } = selectInteraction('discorads:topics:xx', ['tag_music']);

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: false });
    expect(recorded.updates).toEqual([]);
    expect(api.requests).toEqual([]);
  });

  test('picking topics turns ads on and replaces the card, in the member language', async () => {
    api.reply(() => ({
      body: { guildId: 'guild_1', enabled: true, language: 'fr', tagIds: ['tag_music'] },
    }));
    const { interaction, recorded } = selectInteraction('discorads:topics:fr', ['tag_music'], {
      locale: 'fr',
    });

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(api.requests).toMatchObject([
      {
        method: 'PUT',
        path: '/sdk/v1/guilds/guild_1',
        body: { language: 'fr', tagIds: ['tag_music'] },
      },
    ]);
    expect(shownCard(recorded.updates[0])).toEqual({
      flags: 32768,
      color: BRAND,
      logo: 'https://discorads.com/img/icon.png',
      texts: [
        '### Les messages sponsorisés sont activés',
        '**Langue :** Français\n**Thèmes choisis :** 1\nLancez `/discorads disable` pour les arrêter à tout moment.',
        '-# DiscorAds · Messages sponsorisés pour bots Discord',
      ],
      menu: undefined,
    });
  });

  test('picking topics shows an error card when ads could not be turned on', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = selectInteraction('discorads:topics:en', ['tag_music']);

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.updates[0])).toMatchObject({
      color: ERROR,
      texts: ['### DiscorAds could not be reached', expect.any(String), expect.any(String)],
    });
  });

  test('status tells a server where ads are on from one where they are not', async () => {
    api.reply(() => ({
      body: { guildId: 'guild_1', enabled: true, language: 'en', tagIds: ['tag_gaming'] },
    }));
    const on = commandInteraction('discorads', 'status', null);
    await handleInteraction(client, on.interaction);

    api.reply(() => ({ status: 404 }));
    const off = commandInteraction('discorads', 'status', null);
    await handleInteraction(client, off.interaction);

    expect(shownCard(on.recorded.replies[0]).texts.slice(0, 2)).toEqual([
      '### Sponsored messages are on',
      '**Language:** English\n**Topics picked:** 1',
    ]);
    expect(shownCard(off.recorded.replies[0])).toMatchObject({
      color: BRAND,
      texts: [
        '### Sponsored messages are off',
        'Run `/discorads setup` to turn them on for this server.',
        expect.any(String),
      ],
    });
  });

  test('status shows an error card when DiscorAds does not answer', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'status', null);

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR });
  });

  test('disable turns ads off', async () => {
    api.reply(() => ({ status: 204 }));
    const { interaction, recorded } = commandInteraction('discorads', 'disable', null);

    await handleInteraction(client, interaction);

    expect(api.requests).toMatchObject([{ method: 'DELETE', path: '/sdk/v1/guilds/guild_1' }]);
    expect(shownCard(recorded.replies[0])).toMatchObject({
      flags: PRIVATE_CARD,
      color: BRAND,
      texts: ['### Sponsored messages are off', expect.any(String), expect.any(String)],
    });
  });

  test('disable shows an error card when ads could not be turned off', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'disable', null);

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR });
  });

  test('leaves the commands and menus of the bot alone', async () => {
    const command = commandInteraction('quiz', 'start', null);
    const menu = selectInteraction('quizmenu:choices:fr', ['a']);
    const outside = commandInteraction('discorads', 'status', null, { guildId: null });

    expect(await handleInteraction(client, command.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(await handleInteraction(client, menu.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(await handleInteraction(client, outside.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(api.requests).toEqual([]);
  });

  test('reports an answer Discord refused instead of throwing', async () => {
    api.reply(() => ({ status: 204 }));
    const { interaction } = commandInteraction('discorads', 'disable', null, { refuse: true });

    const result = await handleInteraction(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'DELIVERY_FAILED' } });
  });
});
