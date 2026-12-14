import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { answeredInteraction } from '../../tests/support/discord-interactions.js';
import { AD } from '../../tests/support/fixtures.js';
import { DiscorAdsClient } from '../index.js';
import { sendAd } from './index.js';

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
      [
        '/sdk/v1/guilds/guild_1/ads',
        { locale: 'fr', name: 'Quiz Night', description: 'Trivia every Friday', memberCount: 1234 },
      ],
      ['/sdk/v1/ads/ad_1/delivered', { messageId: 'message_1', channelId: 'channel_1' }],
    ]);
  });

  test('still asks for an ad with the server locale when discord.js has not cached the server', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answeredInteraction({ guild: null, guildLocale: 'de' });

    const result = await sendAd(client, interaction);

    expect(result.success).toBe(true);
    expect(recorded.followUps).toEqual([AD.message]);
    expect(api.requests[0]?.body).toEqual({ locale: 'de' });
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
