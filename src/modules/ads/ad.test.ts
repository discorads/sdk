import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../../tests/support/api-server.js';
import { AD } from '../../../tests/support/fixtures.js';
import { DiscorAdsClient } from '../../index.js';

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
