import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { type ApiServer, startApiServer } from '../../../tests/support/api-server.js';
import { AD } from '../../../tests/support/fixtures.js';
import { DiscorAdsClient, type GuildSettings } from '../../index.js';

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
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
        ? { body: { guildId: 'guild_1', enabled: true, language: 'en', tagIds: [] } }
        : { body: { ad: AD } },
    );

    await guild.enable({ language: 'en', tagIds: [] });
    const result = await guild.requestAd();

    expect(result.success).toBe(true);
  });

  test('refuses settings the API would not take, without calling it', async () => {
    const settings = { language: 'xx', tagIds: ['tag_1'] } as unknown as GuildSettings;

    const result = await client.guild('guild_1').enable(settings);

    expect(result).toMatchObject({ success: false, error: { code: 'INVALID_REQUEST' } });
    expect(api.requests).toEqual([]);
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
