import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { discoradsCommand, handleInteraction, sendAd } from '../src/discordjs/index.js';
import { DiscorAdsClient } from '../src/index.js';
import { type ApiServer, startApiServer } from './api-server.js';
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

  test('setup shows the topics to pick, privately', async () => {
    api.reply(() => ({ body: { data: TAGS } }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'fr');

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(recorded.replies).toMatchObject([
      {
        flags: 64,
        components: [
          {
            type: 1,
            components: [
              {
                type: 3,
                custom_id: 'discorads:topics:fr',
                min_values: 1,
                max_values: 2,
                options: [
                  { label: 'Gaming', value: 'tag_gaming' },
                  { label: 'Music', value: 'tag_music' },
                ],
              },
            ],
          },
        ],
      },
    ]);
  });

  test('setup offers at most the 25 topics a Discord menu can hold', async () => {
    const many = Array.from({ length: 30 }, (_, index) => ({
      id: `tag_${index}`,
      name: `Topic ${index}`,
    }));
    api.reply(() => ({ body: { data: many } }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(recorded.replies).toMatchObject([
      { components: [{ components: [{ max_values: 25 }] }] },
    ]);
  });

  test('setup says so when the topics cannot be loaded', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(recorded.replies).toEqual([
      { content: 'DiscorAds could not be reached. Try again in a moment.', flags: 64 },
    ]);
  });

  test('setup says so when DiscorAds lists no topic', async () => {
    api.reply(() => ({ body: { data: [] } }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup', 'en');

    await handleInteraction(client, interaction);

    expect(recorded.replies).toEqual([
      { content: 'DiscorAds could not be reached. Try again in a moment.', flags: 64 },
    ]);
  });

  test('a topic menu that names an unknown language is left alone', async () => {
    const { interaction, recorded } = selectInteraction('discorads:topics:xx', ['tag_music']);

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: false });
    expect(recorded.updates).toEqual([]);
    expect(api.requests).toEqual([]);
  });

  test('picking topics turns ads on with the chosen language and topics', async () => {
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
    expect(recorded.updates).toEqual([
      {
        content:
          'Les messages sponsorisés sont activés sur ce serveur. Lancez `/discorads disable` pour les arrêter.',
        components: [],
      },
    ]);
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

    expect(on.recorded.replies).toEqual([
      { content: 'Sponsored messages are on. Language: en. Topics picked: 1.', flags: 64 },
    ]);
    expect(off.recorded.replies).toEqual([
      {
        content:
          'Sponsored messages are off for this server. Run `/discorads setup` to turn them on.',
        flags: 64,
      },
    ]);
  });

  test('disable turns ads off', async () => {
    api.reply(() => ({ status: 204 }));
    const { interaction, recorded } = commandInteraction('discorads', 'disable', null);

    await handleInteraction(client, interaction);

    expect(api.requests).toMatchObject([{ method: 'DELETE', path: '/sdk/v1/guilds/guild_1' }]);
    expect(recorded.replies).toEqual([
      { content: 'Sponsored messages are now off for this server.', flags: 64 },
    ]);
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
