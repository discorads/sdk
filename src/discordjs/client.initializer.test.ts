import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { discordClient } from '../../tests/support/discord-client.js';
import { commandInteraction } from '../../tests/support/discord-interactions.js';
import { ENDED_AD } from '../../tests/support/fixtures.js';
import { DiscorAdsClient } from '../index.js';
import { discoradsCommand, initialize } from './index.js';

const OLDER_COMMAND = {
  ...discoradsCommand,
  options: [{ type: 1, name: 'setup', description: 'Set up sponsored messages' }],
};

let api: ApiServer;
let discorads: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  discorads = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

const running: Array<() => void> = [];

afterEach(async () => {
  for (const stop of running.splice(0)) {
    stop();
  }
  vi.restoreAllMocks();
  await api.close();
});

function registration() {
  let settle: (result: unknown) => void = () => {};
  const settled = new Promise((resolve) => {
    settle = resolve;
  });
  return { settled, onCommandRegistration: (result: unknown) => settle(result) };
}

describe('initialize', () => {
  test('registers /discorads once the client is ready', async () => {
    const { client, recorded, login } = discordClient();
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });
    expect(recorded.fetched).toEqual([]);
    login();

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('registers right away on a client that is already ready', async () => {
    const { client, recorded } = discordClient({ ready: true });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toHaveLength(1);
  });

  test('leaves the command as Discord stored it when it is up to date', async () => {
    const { client, recorded } = discordClient({ ready: true, registered: [discoradsCommand] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });

    expect(await settled).toEqual({ success: true, data: 'unchanged' });
    expect(recorded.fetched).toEqual([{ withLocalizations: true }]);
    expect(recorded.created).toEqual([]);
  });

  test('replaces a command registered by an older version of the SDK', async () => {
    const { client, recorded } = discordClient({ ready: true, registered: [OLDER_COMMAND] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });

    expect(await settled).toEqual({ success: true, data: 'updated' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('leaves the other commands of the bot alone', async () => {
    const quiz = { name: 'quiz', description: 'Start a quiz' };
    const { client, recorded } = discordClient({ ready: true, registered: [quiz] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('reports a registration Discord refused, without throwing', async () => {
    const { client } = discordClient({ ready: true, refuse: true });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration, removeEndedAds: false });

    expect(await settled).toEqual({
      success: false,
      error: {
        code: 'REGISTRATION_FAILED',
        message: 'Discord refused to register /discorads: Missing Access',
      },
    });
  });

  test('registers nothing when the bot registers its commands itself', async () => {
    const { client, recorded, login } = discordClient();
    const onCommandRegistration = vi.fn<(result: unknown) => void>();

    initialize(discorads, client, {
      registerCommand: false,
      removeEndedAds: false,
      onCommandRegistration,
    });
    login();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(recorded.fetched).toEqual([]);
    expect(recorded.created).toEqual([]);
    expect(onCommandRegistration).not.toHaveBeenCalled();
  });

  test('answers /discorads, with or without registering it', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: true, disabledAt: null } }));
    const { client } = discordClient();
    const { interaction, recorded } = commandInteraction('discorads', 'status');

    initialize(discorads, client, { registerCommand: false });
    client.emit('interactionCreate', interaction);
    await vi.waitFor(() => expect(recorded.replies).toHaveLength(1));

    expect(api.requests).toMatchObject([{ method: 'GET', path: '/sdk/v1/guilds/guild_1' }]);
  });

  test('lets other interactions through to the bot', async () => {
    const { client } = discordClient();
    const { interaction, recorded } = commandInteraction('quiz', 'start');

    initialize(discorads, client, { registerCommand: false });
    client.emit('interactionCreate', interaction);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(recorded.replies).toEqual([]);
    expect(api.requests).toEqual([]);
  });
});

describe('deleting the ads that ended in the background', () => {
  const ENDED_ROUTE = '/channels/channel_0/messages/message_0';
  const OTHER_ENDED = { id: 'ad_9', messageId: 'message_9', channelId: 'channel_9' };

  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  function bot(shape: Parameters<typeof discordClient>[0] = {}) {
    const made = discordClient(shape);
    running.push(made.destroy);
    return made;
  }

  function listing(endedAds: unknown[], retryAfterSeconds = 60, removal = 204) {
    api.reply((request) =>
      request.method === 'GET'
        ? { body: { ads: endedAds, retryAfterSeconds } }
        : { status: removal },
    );
  }

  function listings(): URL[] {
    return api.requests
      .filter((request) => request.method === 'GET')
      .map((request) => new URL(request.path, api.baseUrl));
  }

  function reports(): string[] {
    return api.requests
      .filter((request) => request.method === 'PATCH')
      .map((request) => `${request.path} ${(request.body as { status: string }).status}`);
  }

  test('starts once the client is ready, deletes each message and reports it removed', async () => {
    listing([ENDED_AD]);
    const { client, deletions, login } = bot();

    initialize(discorads, client, { registerCommand: false });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(api.requests).toEqual([]);
    login();

    await vi.waitFor(() => expect(reports()).toEqual(['/sdk/v1/ads/ad_0 removed']));
    expect(deletions.map((deletion) => deletion.route)).toEqual([ENDED_ROUTE]);
    expect(listings()[0]?.search).toBe('?status=ended');
  });

  test('registers the command and deletes the ended ads with the default options', async () => {
    listing([ENDED_AD]);
    const { client, recorded } = bot({ ready: true });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toEqual([discoradsCommand]);
    await vi.waitFor(() => expect(reports()).toEqual(['/sdk/v1/ads/ad_0 removed']));
  });

  test('asks only for the shards the sharding manager gave the client', async () => {
    listing([]);
    const { client } = bot({ ready: true, shard: { ids: [3], count: 8 } });

    initialize(discorads, client, { registerCommand: false });

    await vi.waitFor(() => expect(listings()).toHaveLength(1));
    expect(Object.fromEntries(listings()[0]?.searchParams ?? [])).toEqual({
      status: 'ended',
      shards: '3',
      shardCount: '8',
    });
  });

  test('asks for the shards given to initialize rather than those of the client', async () => {
    listing([]);
    const { client } = bot({ ready: true, shard: { ids: [3], count: 8 } });

    initialize(discorads, client, { registerCommand: false, shards: { ids: [0, 1], count: 4 } });

    await vi.waitFor(() => expect(listings()).toHaveLength(1));
    expect(Object.fromEntries(listings()[0]?.searchParams ?? [])).toEqual({
      status: 'ended',
      shards: '0,1',
      shardCount: '4',
    });
  });

  test('reports a message Discord refuses to delete as impossible to remove, and never retries it', async () => {
    listing([ENDED_AD]);
    const { client } = bot({
      ready: true,
      deleteErrors: { [ENDED_ROUTE]: { code: 50001, status: 403 } },
    });

    initialize(discorads, client, { registerCommand: false });

    await vi.waitFor(() => expect(reports()).toEqual(['/sdk/v1/ads/ad_0 removal_failed']));
  });

  test('reports nothing when Discord limits the bot, so the ad is listed again', async () => {
    listing([ENDED_AD], 0.05);
    const { client, deletions } = bot({
      ready: true,
      deleteErrors: { [ENDED_ROUTE]: { code: 0, status: 429 } },
    });

    initialize(discorads, client, { registerCommand: false });

    await vi.waitFor(() => expect(deletions.length).toBeGreaterThanOrEqual(2));
    expect(reports()).toEqual([]);
  });

  test('spreads the deletions of one list over the time before the next', async () => {
    listing([ENDED_AD, OTHER_ENDED], 0.4);
    const { client, deletions } = bot({ ready: true });

    initialize(discorads, client, { registerCommand: false });

    await vi.waitFor(() => expect(deletions.length).toBeGreaterThanOrEqual(2));
    const [first, second] = deletions;
    expect(second?.route).toBe('/channels/channel_9/messages/message_9');
    expect((second?.at ?? 0) - (first?.at ?? 0)).toBeGreaterThanOrEqual(150);
  });

  test('asks again once the time the API set has passed', async () => {
    listing([], 0.05);
    const { client } = bot({ ready: true });

    initialize(discorads, client, { registerCommand: false });

    await vi.waitFor(() => expect(listings().length).toBeGreaterThanOrEqual(3));
  });

  test('stops once the client is no longer ready', async () => {
    listing([], 0.05);
    const { client, destroy } = bot({ ready: true });
    initialize(discorads, client, { registerCommand: false });
    await vi.waitFor(() => expect(listings().length).toBeGreaterThanOrEqual(1));

    destroy();
    const asked = listings().length;
    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(listings().length).toBeLessThanOrEqual(asked + 1);
  });

  test('asks for nothing when the bot deletes the ended ads itself', async () => {
    listing([ENDED_AD]);
    const { client, login } = bot();

    initialize(discorads, client, { registerCommand: false, removeEndedAds: false });
    login();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(api.requests).toEqual([]);
  });
});
