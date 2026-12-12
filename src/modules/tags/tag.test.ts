import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { type ApiServer, startApiServer } from '../../../tests/support/api-server.js';
import { DiscorAdsClient } from '../../index.js';

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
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
