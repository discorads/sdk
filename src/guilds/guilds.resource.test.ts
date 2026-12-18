import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { AD } from '../../tests/support/fixtures.js';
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

describe('turning sponsored messages off and back on', () => {
  test('turns them back on without sending anything', async () => {
    const guild = { guildId: 'guild_1', enabled: true, disabledAt: null };
    api.reply(() => ({ body: guild }));

    const result = await client.guilds.enable('guild_1');

    expect(result).toEqual({ success: true, data: guild });
    expect(api.requests).toEqual([
      {
        method: 'PUT',
        path: '/sdk/v1/guilds/guild_1',
        authorization: 'Bearer da_test_key',
        body: undefined,
      },
    ]);
  });

  test('asks for an ad right after the server is turned back on', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'GUILD_NOT_ENABLED', retryAfterSeconds: 3600 } }));
    await client.ads.request('guild_1');
    api.reply((request) =>
      request.method === 'PUT'
        ? { body: { guildId: 'guild_1', enabled: true, disabledAt: null } }
        : { body: { ad: AD } },
    );

    await client.guilds.enable('guild_1');
    const result = await client.ads.request('guild_1');

    expect(result.success).toBe(true);
  });

  test('turns them off', async () => {
    api.reply(() => ({ status: 204 }));

    const result = await client.guilds.disable('guild_1');

    expect(result.success).toBe(true);
    expect(api.requests[0]).toMatchObject({ method: 'DELETE', path: '/sdk/v1/guilds/guild_1' });
  });

  test('tells since when they are off', async () => {
    const guild = { guildId: 'guild_1', enabled: false, disabledAt: '2026-12-01T10:00:00.000Z' };
    api.reply(() => ({ body: guild }));

    const result = await client.guilds.get('guild_1');

    expect(result).toEqual({ success: true, data: guild });
    expect(api.requests[0]).toMatchObject({ method: 'GET', path: '/sdk/v1/guilds/guild_1' });
  });

  test('rejects a state the API describes without its date', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: false } }));

    const result = await client.guilds.get('guild_1');

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_RESPONSE' } });
  });

  test('escapes the server identifier in the address', async () => {
    api.reply(() => ({ body: {} }));

    await client.guilds.get('a/b');

    expect(api.requests[0]?.path).toBe('/sdk/v1/guilds/a%2Fb');
  });
});
