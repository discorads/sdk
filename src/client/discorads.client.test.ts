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

describe('reading the application', () => {
  test('returns the application and its mode', async () => {
    const application = { id: 'app_1', name: 'QuizBot', mode: 'test' };
    api.reply(() => ({ body: application }));

    expect(await client.me()).toEqual({ success: true, data: application });
  });

  test('rejects an application the API describes incompletely', async () => {
    api.reply(() => ({ body: { id: 'app_1', name: 'QuizBot' } }));

    expect(await client.me()).toMatchObject({
      success: false,
      error: { code: 'INVALID_RESPONSE' },
    });
  });
});

describe('listing the topics', () => {
  test('lists the topics', async () => {
    api.reply(() => ({ body: { data: [{ id: 'tag_1', name: 'Gaming' }] } }));

    expect(await client.tags()).toEqual({
      success: true,
      data: [{ id: 'tag_1', name: 'Gaming' }],
    });
  });
});
