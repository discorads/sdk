import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { DiscorAdsClient } from '../index.js';

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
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
    [409, 'CONFLICT'],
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
    api.reply(() =>
      api.requests.length === 1
        ? { status: 503 }
        : { body: { id: 'app_1', name: 'QuizBot', mode: 'test' } },
    );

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

    const result = await client.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'TIMEOUT' } });
  });

  test('reports an unreachable API', async () => {
    const offline = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: 'http://127.0.0.1:1' });

    const result = await offline.ads.request('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'NETWORK_ERROR' } });
  });

  test('rejects a body that is not JSON', async () => {
    api.reply(() => ({ rawBody: '<html>' }));

    const result = await client.me();

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });
});
