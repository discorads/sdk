import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { DiscorAdsClient } from '../src/index.js';
import { type ApiServer, startApiServer } from './api-server.js';

const AD = {
  id: 'ad_1',
  sandbox: false,
  message: { embeds: [{ title: 'Try Acme' }], components: [] },
};

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});

describe('requesting an ad', () => {
  test('returns the message to post and sends the API key', async () => {
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: true, data: { id: 'ad_1', message: AD.message } });
    expect(api.requests).toEqual([
      {
        method: 'POST',
        path: '/sdk/v1/guilds/guild_1/ads',
        authorization: 'Bearer da_test_key',
        body: {},
      },
    ]);
  });

  test('tells when an ad comes from the sandbox', async () => {
    api.reply(() => ({ body: { ad: { ...AD, sandbox: true } } }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: true, data: { sandbox: true } });
  });

  test('reports why there is no ad and when to ask again', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL', retryAfterSeconds: 120 } }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({
      success: false,
      error: { code: 'NO_FILL', retryAfterSeconds: 120 },
    });
  });

  test('does not call the API again while the server is on cooldown', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    const guild = client.guild('guild_1');
    await guild.requestAd();

    vi.setSystemTime(Date.now() + 600_000);
    const result = await guild.requestAd();

    expect(result).toMatchObject({
      success: false,
      error: { code: 'COOLDOWN_ACTIVE', retryAfterSeconds: 1200 },
    });
    expect(api.requests).toHaveLength(1);
  });

  test('asks the API again once the cooldown is over', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    const guild = client.guild('guild_1');
    await guild.requestAd();

    vi.setSystemTime(Date.now() + 1_800_000);
    const result = await guild.requestAd();

    expect(result.success).toBe(true);
    expect(api.requests).toHaveLength(2);
  });

  test('keeps the cooldown of one server away from another', async () => {
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    await client.guild('guild_1').requestAd();

    const result = await client.guild('guild_2').requestAd();

    expect(result.success).toBe(true);
    expect(api.requests).toHaveLength(2);
  });

  test('never asks for an ad in an age-restricted channel', async () => {
    const result = await client.guild('guild_1').requestAd({ nsfw: true });

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toHaveLength(0);
  });

  test('is not repeated when the API fails, so two ads are never reserved', async () => {
    api.reply(() => ({ status: 500 }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: false, error: { code: 'SERVER_ERROR' } });
    expect(api.requests).toHaveLength(1);
  });

  test('rejects a payload that is not an ad answer', async () => {
    api.reply(() => ({ body: { unexpected: true } }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});

describe('confirming an ad', () => {
  test('reports where the ad was posted', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const requested = await client.guild('guild_1').requestAd();
    if (!requested.success) {
      expect.fail('the ad request should have succeeded');
    }

    const confirmed = await requested.data.confirm({ messageId: 'msg_1', channelId: 'chan_1' });

    expect(confirmed).toEqual({ success: true, data: undefined });
    expect(api.requests[1]).toMatchObject({
      method: 'POST',
      path: '/sdk/v1/ads/ad_1/delivered',
      body: { messageId: 'msg_1', channelId: 'chan_1' },
    });
  });
});

describe('turning ads on and off', () => {
  test('sends the settings the administrator chose', async () => {
    const guild = { guildId: 'guild_1', enabled: true, language: 'fr', tagIds: ['tag_1'] };
    api.reply(() => ({ body: guild }));

    const result = await client.guild('guild_1').enable({ language: 'fr', tagIds: ['tag_1'] });

    expect(result).toEqual({ success: true, data: guild });
    expect(api.requests[0]).toMatchObject({
      method: 'PUT',
      path: '/sdk/v1/guilds/guild_1',
      body: { language: 'fr', tagIds: ['tag_1'] },
    });
  });

  test('asks for an ad right after the server is enabled', async () => {
    const guild = client.guild('guild_1');
    api.reply(() => ({ body: { ad: null, reason: 'GUILD_NOT_ENABLED', retryAfterSeconds: 3600 } }));
    await guild.requestAd();
    api.reply((request) =>
      request.method === 'PUT'
        ? { body: { guildId: 'guild_1', enabled: true } }
        : { body: { ad: AD } },
    );

    await guild.enable({ language: 'en', tagIds: [] });
    const result = await guild.requestAd();

    expect(result.success).toBe(true);
  });

  test('turns ads off', async () => {
    api.reply(() => ({ status: 204 }));

    const result = await client.guild('guild_1').disable();

    expect(result.success).toBe(true);
    expect(api.requests[0]).toMatchObject({ method: 'DELETE', path: '/sdk/v1/guilds/guild_1' });
  });

  test('escapes the server identifier in the address', async () => {
    api.reply(() => ({ body: {} }));

    await client.guild('a/b').get();

    expect(api.requests[0]?.path).toBe('/sdk/v1/guilds/a%2Fb');
  });
});

describe('reading the application', () => {
  test('returns the application and its mode', async () => {
    const application = { id: 'app_1', name: 'QuizBot', mode: 'test' };
    api.reply(() => ({ body: application }));

    expect(await client.me()).toEqual({ success: true, data: application });
  });

  test('lists the topics', async () => {
    api.reply(() => ({ body: { data: [{ id: 'tag_1', name: 'Gaming' }] } }));

    expect(await client.tags()).toEqual({
      success: true,
      data: [{ id: 'tag_1', name: 'Gaming' }],
    });
  });
});

describe('when something goes wrong', () => {
  test('fails without calling the API when no key is given', async () => {
    const keyless = new DiscorAdsClient({ apiKey: undefined, baseUrl: api.baseUrl });

    const result = await keyless.me();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_API_KEY' } });
    expect(api.requests).toHaveLength(0);
  });

  test.each([
    [400, 'INVALID_REQUEST'],
    [401, 'INVALID_API_KEY'],
    [403, 'APPLICATION_DISABLED'],
    [404, 'NOT_FOUND'],
    [418, 'INVALID_RESPONSE'],
  ])('maps status %i to %s without retrying', async (status, code) => {
    api.reply(() => ({ status }));

    const result = await client.me();

    expect(result).toMatchObject({ success: false, error: { code } });
    expect(api.requests).toHaveLength(1);
  });

  test('passes on the wait the API asks for when the rate limit is hit', async () => {
    api.reply(() => ({ status: 429, headers: { 'retry-after': '42' } }));

    const result = await client.me();

    expect(result).toMatchObject({
      success: false,
      error: { code: 'RATE_LIMITED', retryAfterSeconds: 42 },
    });
  });

  test('gives no wait when the API does not name one', async () => {
    api.reply(() => ({ status: 429 }));

    const result = await client.me();

    expect(result).toEqual({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'The DiscorAds API answered with status 429.' },
    });
  });

  test('repeats a safe call once after a server error', async () => {
    api.reply(() => (api.requests.length === 1 ? { status: 503 } : { body: { id: 'app_1' } }));

    const result = await client.me();

    expect(result.success).toBe(true);
    expect(api.requests).toHaveLength(2);
  });

  test('gives up after the second server error', async () => {
    api.reply(() => ({ status: 503 }));

    const result = await client.me();

    expect(result).toMatchObject({ success: false, error: { code: 'SERVER_ERROR' } });
    expect(api.requests).toHaveLength(2);
  });

  test('gives up when the API is too slow', async () => {
    api.reply(() => ({ delayMs: 600, body: {} }));

    const result = await client.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: false, error: { code: 'TIMEOUT' } });
  });

  test('reports an unreachable API', async () => {
    const offline = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: 'http://127.0.0.1:1' });

    const result = await offline.guild('guild_1').requestAd();

    expect(result).toMatchObject({ success: false, error: { code: 'NETWORK_ERROR' } });
  });

  test('rejects a body that is not JSON', async () => {
    api.reply(() => ({ rawBody: '<html>' }));

    const result = await client.me();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});
