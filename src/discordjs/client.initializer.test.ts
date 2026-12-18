import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import { discordClient } from '../../tests/support/discord-client.js';
import { commandInteraction } from '../../tests/support/discord-interactions.js';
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

afterEach(async () => {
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

    initialize(discorads, client, { onCommandRegistration });
    expect(recorded.fetched).toEqual([]);
    login();

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('registers right away on a client that is already ready', async () => {
    const { client, recorded } = discordClient({ ready: true });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toHaveLength(1);
  });

  test('leaves the command as Discord stored it when it is up to date', async () => {
    const { client, recorded } = discordClient({ ready: true, registered: [discoradsCommand] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

    expect(await settled).toEqual({ success: true, data: 'unchanged' });
    expect(recorded.fetched).toEqual([{ withLocalizations: true }]);
    expect(recorded.created).toEqual([]);
  });

  test('replaces a command registered by an older version of the SDK', async () => {
    const { client, recorded } = discordClient({ ready: true, registered: [OLDER_COMMAND] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

    expect(await settled).toEqual({ success: true, data: 'updated' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('leaves the other commands of the bot alone', async () => {
    const quiz = { name: 'quiz', description: 'Start a quiz' };
    const { client, recorded } = discordClient({ ready: true, registered: [quiz] });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

    expect(await settled).toEqual({ success: true, data: 'created' });
    expect(recorded.created).toEqual([discoradsCommand]);
  });

  test('reports a registration Discord refused, without throwing', async () => {
    const { client } = discordClient({ ready: true, refuse: true });
    const { settled, onCommandRegistration } = registration();

    initialize(discorads, client, { onCommandRegistration });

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

    initialize(discorads, client, { registerCommand: false, onCommandRegistration });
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
