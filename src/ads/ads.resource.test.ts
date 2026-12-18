import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { AD, ENDED_AD } from '../../tests/support/fixtures.js';
import { DiscorAdsClient } from '../index.js';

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

describe('describing the server with an ad request', () => {
  test('sends what the bot knows about the server', async () => {
    api.reply(() => ({ body: { ad: AD } }));

    await client.ads.request('guild_1', {
      locale: 'fr',
      name: 'Quiz Night',
      description: null,
      memberCount: 1234,
    });

    expect(api.requests[0]?.body).toEqual({
      locale: 'fr',
      name: 'Quiz Night',
      description: null,
      memberCount: 1234,
    });
  });

  test('sends only the server context, never the options of the request', async () => {
    api.reply(() => ({ body: { ad: AD } }));
    const options = { nsfw: false, name: 'Quiz Night', channelId: 'channel_1' };

    await client.ads.request('guild_1', options);

    expect(api.requests[0]?.body).toEqual({ name: 'Quiz Night' });
  });

  test('cuts texts longer than the API takes instead of failing', async () => {
    api.reply(() => ({ body: { ad: AD } }));

    const result = await client.ads.request('guild_1', {
      locale: 'x'.repeat(20),
      name: 'n'.repeat(150),
      description: 'd'.repeat(1200),
    });

    expect(result.success).toBe(true);
    expect(api.requests[0]?.body).toEqual({
      locale: 'x'.repeat(16),
      name: 'n'.repeat(100),
      description: 'd'.repeat(1000),
    });
  });

  test('never cuts a character in half', async () => {
    api.reply(() => ({ body: { ad: AD } }));

    await client.ads.request('guild_1', { name: `${'n'.repeat(99)}🎮 Arcade` });

    expect(api.requests[0]?.body).toEqual({ name: 'n'.repeat(99) });
  });
});

describe('requesting an ad', () => {
  test('returns the message to post and sends the API key', async () => {
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));

    const result = await client.ads.request('guild_1');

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

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: true, data: { sandbox: true } });
  });

  test('reports why there is no ad and when to ask again', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL', retryAfterSeconds: 120 } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({
      success: false,
      error: { code: 'NO_FILL', retryAfterSeconds: 120 },
    });
  });

  test('does not call the API again while the server is on cooldown', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    await client.ads.request('guild_1');

    vi.setSystemTime(Date.now() + 600_000);
    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({
      success: false,
      error: { code: 'COOLDOWN_ACTIVE', retryAfterSeconds: 1200 },
    });
    expect(api.requests).toHaveLength(1);
  });

  test('asks the API again once the cooldown is over', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    await client.ads.request('guild_1');

    vi.setSystemTime(Date.now() + 1_800_000);
    const result = await client.ads.request('guild_1');

    expect(result.success).toBe(true);
    expect(api.requests).toHaveLength(2);
  });

  test('keeps the cooldown of a server each time the bot asks for that server again', async () => {
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    await client.ads.request('guild_1');

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'COOLDOWN_ACTIVE' } });
    expect(api.requests).toHaveLength(1);
  });

  test('keeps the cooldown of one server away from another', async () => {
    api.reply(() => ({ body: { ad: AD, retryAfterSeconds: 1800 } }));
    await client.ads.request('guild_1');

    const result = await client.ads.request('guild_2');

    expect(result.success).toBe(true);
    expect(api.requests).toHaveLength(2);
  });

  test('never asks for an ad in an age-restricted channel', async () => {
    const result = await client.ads.request('guild_1', { nsfw: true });

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toHaveLength(0);
  });

  test('is not repeated when the API fails, so two ads are never reserved', async () => {
    api.reply(() => ({ status: 500 }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'SERVER_ERROR' } });
    expect(api.requests).toHaveLength(1);
  });

  test('keeps what an embed holds beyond the fields the SDK checks', async () => {
    const embed = { ...AD.message.embeds[0], video: { url: 'https://acme.dev/demo.mp4' } };
    const ad = { ...AD, message: { ...AD.message, embeds: [embed] } };
    api.reply(() => ({ body: { ad } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: true, data: { message: { embeds: [embed] } } });
  });

  const [linkRow] = AD.message.components;
  const linkButton = linkRow?.components[0];

  test.each([
    {
      case: 'a button that is not a link',
      row: { type: 1, components: [{ ...linkButton, style: 1 }] },
    },
    {
      case: 'a component that is not a button',
      row: { type: 1, components: [{ ...linkButton, type: 3 }] },
    },
    { case: 'a row that is not an action row', row: { ...linkRow, type: 2 } },
  ])('rejects an ad with $case', async ({ row }) => {
    api.reply(() => ({ body: { ad: { ...AD, message: { ...AD.message, components: [row] } } } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });

  test('rejects an ad whose embed has a field of the wrong type', async () => {
    const embed = { ...AD.message.embeds[0], color: '#815CF0' };
    api.reply(() => ({ body: { ad: { ...AD, message: { ...AD.message, embeds: [embed] } } } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });

  test('rejects a payload that is not an ad answer', async () => {
    api.reply(() => ({ body: { unexpected: true } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});

describe('confirming an ad', () => {
  test('reports where the ad was posted', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const requested = await client.ads.request('guild_1');
    if (!requested.success) {
      expect.fail('the ad request should have succeeded');
    }

    const confirmed = await requested.data.confirm({ messageId: 'msg_1', channelId: 'chan_1' });

    expect(confirmed).toEqual({ success: true, data: undefined });
    expect(api.requests[1]).toMatchObject({
      method: 'PATCH',
      path: '/sdk/v1/ads/ad_1',
      body: { status: 'delivered', messageId: 'msg_1', channelId: 'chan_1' },
    });
  });
});

describe('ads that ended', () => {
  test('tells when an ad ends', async () => {
    api.reply(() => ({ body: { ad: { ...AD, endsAt: '2026-12-17T11:00:00.000Z' } } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: true, data: { endsAt: '2026-12-17T11:00:00.000Z' } });
  });

  test('hands out the ended ads the API listed with an ad, once', async () => {
    api.reply(() => ({ body: { ad: AD, endedAds: [ENDED_AD] } }));
    await client.ads.request('guild_1');

    const first = client.ads.takeEnded('guild_1');
    const second = client.ads.takeEnded('guild_1');

    expect(first).toMatchObject([ENDED_AD]);
    expect(second).toEqual([]);
  });

  test('hands out the ended ads the API listed when there is no ad to post', async () => {
    api.reply(() => ({
      body: { ad: null, reason: 'GUILD_NOT_ENABLED', endedAds: [ENDED_AD] },
    }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'GUILD_NOT_ENABLED' } });
    expect(client.ads.takeEnded('guild_1')).toMatchObject([ENDED_AD]);
  });

  test('lists an ended ad once when the API lists it again before it is handed out', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL', endedAds: [ENDED_AD] } }));
    await client.ads.request('guild_1');
    await client.ads.request('guild_1');

    expect(client.ads.takeEnded('guild_1')).toHaveLength(1);
  });

  test('hands out the ended ads of a server only for that server', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL', endedAds: [ENDED_AD] } }));
    await client.ads.request('guild_1');

    expect(client.ads.takeEnded('guild_2')).toEqual([]);
    expect(client.ads.takeEnded('guild_1')).toMatchObject([ENDED_AD]);
  });

  test('hands out nothing when the API lists no ended ad', async () => {
    api.reply(() => ({ body: { ad: AD } }));
    await client.ads.request('guild_1');

    expect(client.ads.takeEnded('guild_1')).toEqual([]);
  });

  test('reports the message of an ended ad deleted', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads')
        ? { body: { ad: null, reason: 'NO_FILL', endedAds: [ENDED_AD] } }
        : { status: 204 },
    );
    await client.ads.request('guild_1');
    const [ended] = client.ads.takeEnded('guild_1');

    const removed = await ended?.confirmRemoved();

    expect(removed).toEqual({ success: true, data: undefined });
    expect(api.requests[1]).toEqual({
      method: 'PATCH',
      path: '/sdk/v1/ads/ad_0',
      authorization: 'Bearer da_test_key',
      body: { status: 'removed' },
    });
  });

  test('returns the failure when the API cannot record the deletion', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads')
        ? { body: { ad: null, reason: 'NO_FILL', endedAds: [ENDED_AD] } }
        : { status: 500 },
    );
    await client.ads.request('guild_1');
    const [ended] = client.ads.takeEnded('guild_1');

    const removed = await ended?.confirmRemoved();

    expect(removed).toMatchObject({ success: false, error: { code: 'SERVER_ERROR' } });
  });

  test('rejects an ended ad the API describes without its message', async () => {
    api.reply(() => ({ body: { ad: AD, endedAds: [{ id: 'ad_0' }] } }));

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});

describe('listing the ads that ended', () => {
  test('asks for the ended ads of every server when the bot has no shards', async () => {
    api.reply(() => ({ body: { ads: [ENDED_AD], retryAfterSeconds: 60 } }));

    const result = await client.ads.listEnded();

    expect(result).toMatchObject({
      success: true,
      data: { ads: [ENDED_AD], retryAfterSeconds: 60 },
    });
    expect(api.requests).toEqual([
      {
        method: 'GET',
        path: '/sdk/v1/ads?status=ended',
        authorization: 'Bearer da_test_key',
        body: undefined,
      },
    ]);
  });

  test('asks only for the servers of the shards the process holds', async () => {
    api.reply(() => ({ body: { ads: [], retryAfterSeconds: 60 } }));

    await client.ads.listEnded({ ids: [2, 3], count: 16 });

    const url = new URL(api.requests[0]?.path ?? '', api.baseUrl);
    expect(url.pathname).toBe('/sdk/v1/ads');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      status: 'ended',
      shards: '2,3',
      shardCount: '16',
    });
  });

  test('reports a listed ad deleted, or impossible to delete', async () => {
    api.reply((request) =>
      request.method === 'GET'
        ? { body: { ads: [ENDED_AD], retryAfterSeconds: 60 } }
        : { status: 204 },
    );
    const listed = await client.ads.listEnded();
    const [ended] = listed.success ? listed.data.ads : [];

    const removed = await ended?.confirmRemoved();
    const failed = await ended?.reportRemovalFailed();

    expect(removed).toEqual({ success: true, data: undefined });
    expect(failed).toEqual({ success: true, data: undefined });
    expect(api.requests.slice(1).map(({ method, path, body }) => [method, path, body])).toEqual([
      ['PATCH', '/sdk/v1/ads/ad_0', { status: 'removed' }],
      ['PATCH', '/sdk/v1/ads/ad_0', { status: 'removal_failed' }],
    ]);
  });

  test('hands out the ads listed with an ad request with the same two reports', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads')
        ? { body: { ad: null, reason: 'NO_FILL', endedAds: [ENDED_AD] } }
        : { status: 204 },
    );
    await client.ads.request('guild_1');
    const [ended] = client.ads.takeEnded('guild_1');

    await ended?.reportRemovalFailed();

    expect(api.requests[1]).toMatchObject({
      method: 'PATCH',
      path: '/sdk/v1/ads/ad_0',
      body: { status: 'removal_failed' },
    });
  });

  test('returns the failure of the API', async () => {
    api.reply(() => ({ status: 401 }));

    const result = await client.ads.listEnded();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_API_KEY' } });
  });

  test('rejects a list without the time to wait', async () => {
    api.reply(() => ({ body: { ads: [ENDED_AD] } }));

    const result = await client.ads.listEnded();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});
