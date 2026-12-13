import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { type ApiServer, startApiServer } from '../../../tests/support/api-server.js';
import {
  commandInteraction,
  selectInteraction,
} from '../../../tests/support/discord-interactions.js';
import { DiscorAdsClient } from '../../index.js';
import { discoradsCommand, handleInteraction } from '../index.js';

interface ShownCard {
  flags: number;
  color: number;
  logo: string;
  texts: string[];
}

function shownCard(payload: unknown): ShownCard {
  const { flags, components } = payload as {
    flags: number;
    components: [{ accent_color: number; components: Record<string, unknown>[] }];
  };
  const [container] = components;
  const [section, ...rest] = container.components as [
    { components: { content: string }[]; accessory: { media: { url: string } } },
    ...{ content?: string }[],
  ];
  return {
    flags,
    color: container.accent_color,
    logo: section.accessory.media.url,
    texts: [
      ...section.components.map((text) => text.content),
      ...rest.flatMap((component) => (component.content ? [component.content] : [])),
    ],
  };
}

const PRIVATE_CARD = 64 | 32768;
const BRAND = 0x815cf0;
const ERROR = 0xca2121;
const LOGO = 'https://discorads.com/img/icon.png';
const FOOTER_EN = '-# DiscorAds · Sponsored messages for Discord bots';
const FOOTER_FR = '-# DiscorAds · Messages sponsorisés pour bots Discord';

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
});

describe('the discorads command', () => {
  test('is reserved to members who manage the server, with no setup to run', () => {
    expect(discoradsCommand).toMatchObject({
      name: 'discorads',
      default_member_permissions: '32',
      contexts: [0],
    });
    expect(discoradsCommand.options?.map((option) => option.name)).toEqual([
      'status',
      'enable',
      'disable',
    ]);
  });

  test('status on a server where sponsored messages are on', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: true, disabledAt: null } }));
    const { interaction, recorded } = commandInteraction('discorads', 'status');

    const result = await handleInteraction(client, interaction);

    expect(result).toEqual({ success: true, data: true });
    expect(api.requests).toMatchObject([{ method: 'GET', path: '/sdk/v1/guilds/guild_1' }]);
    expect(recorded.replies[0]).not.toHaveProperty('content');
    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: BRAND,
      logo: LOGO,
      texts: [
        '### Sponsored messages are on',
        'Run `/discorads disable` to turn them off for this server.',
        FOOTER_EN,
      ],
    });
  });

  test('status on a server where an administrator turned them off shows the date', async () => {
    api.reply(() => ({
      body: { guildId: 'guild_1', enabled: false, disabledAt: '2026-12-01T10:00:00.000Z' },
    }));
    const { interaction, recorded } = commandInteraction('discorads', 'status', { locale: 'fr' });

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: BRAND,
      logo: LOGO,
      texts: [
        '### Les messages sponsorisés sont désactivés',
        'Désactivés le <t:1796119200:D>. Lancez `/discorads enable` pour les réactiver.',
        FOOTER_FR,
      ],
    });
  });

  test('status on a server turned off at an unknown date still says it is off', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: false, disabledAt: null } }));
    const en = commandInteraction('discorads', 'status');
    const fr = commandInteraction('discorads', 'status', { locale: 'fr' });

    await handleInteraction(client, en.interaction);
    await handleInteraction(client, fr.interaction);

    expect(shownCard(en.recorded.replies[0]).texts.slice(0, 2)).toEqual([
      '### Sponsored messages are off',
      'Run `/discorads enable` to turn them back on.',
    ]);
    expect(shownCard(fr.recorded.replies[0]).texts.slice(0, 2)).toEqual([
      '### Les messages sponsorisés sont désactivés',
      'Lancez `/discorads enable` pour les réactiver.',
    ]);
  });

  test('status shows an error card when DiscorAds does not know the server', async () => {
    api.reply(() => ({ status: 404 }));
    const { interaction, recorded } = commandInteraction('discorads', 'status');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({
      color: ERROR,
      texts: ['### DiscorAds could not be reached', expect.any(String), FOOTER_EN],
    });
  });

  test('status shows an error card when DiscorAds does not answer', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'status');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: ERROR,
      logo: LOGO,
      texts: [
        '### DiscorAds could not be reached',
        'Nothing was changed. Try again in a moment.',
        FOOTER_EN,
      ],
    });
  });

  test('disable turns sponsored messages off', async () => {
    api.reply(() => ({ status: 204 }));
    const { interaction, recorded } = commandInteraction('discorads', 'disable');

    await handleInteraction(client, interaction);

    expect(api.requests).toMatchObject([{ method: 'DELETE', path: '/sdk/v1/guilds/guild_1' }]);
    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: BRAND,
      logo: LOGO,
      texts: [
        '### Sponsored messages are off',
        'This server no longer receives sponsored messages. Run `/discorads enable` to turn them back on.',
        FOOTER_EN,
      ],
    });
  });

  test('disable shows an error card when they could not be turned off', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'disable');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR });
  });

  test('enable turns sponsored messages back on, in the member language', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: true, disabledAt: null } }));
    const { interaction, recorded } = commandInteraction('discorads', 'enable', { locale: 'fr' });

    await handleInteraction(client, interaction);

    expect(api.requests).toMatchObject([
      { method: 'PUT', path: '/sdk/v1/guilds/guild_1', body: undefined },
    ]);
    expect(shownCard(recorded.replies[0])).toEqual({
      flags: PRIVATE_CARD,
      color: BRAND,
      logo: LOGO,
      texts: [
        '### Les messages sponsorisés sont réactivés',
        'Lancez `/discorads disable` pour les désactiver à tout moment.',
        FOOTER_FR,
      ],
    });
  });

  test('enable shows an error card when they could not be turned back on', async () => {
    api.reply(() => ({ status: 500 }));
    const { interaction, recorded } = commandInteraction('discorads', 'enable');

    await handleInteraction(client, interaction);

    expect(shownCard(recorded.replies[0])).toMatchObject({ color: ERROR });
  });

  test('a setup left registered from an older version shows the status', async () => {
    api.reply(() => ({ body: { guildId: 'guild_1', enabled: true, disabledAt: null } }));
    const { interaction, recorded } = commandInteraction('discorads', 'setup');

    await handleInteraction(client, interaction);

    expect(api.requests).toMatchObject([{ method: 'GET', path: '/sdk/v1/guilds/guild_1' }]);
    expect(shownCard(recorded.replies[0]).texts[0]).toBe('### Sponsored messages are on');
  });

  test('leaves the commands and menus of the bot alone', async () => {
    const command = commandInteraction('quiz', 'start');
    const menu = selectInteraction('discorads:topics:fr');
    const outside = commandInteraction('discorads', 'status', { guildId: null });

    expect(await handleInteraction(client, command.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(await handleInteraction(client, menu.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(await handleInteraction(client, outside.interaction)).toEqual({
      success: true,
      data: false,
    });
    expect(api.requests).toEqual([]);
  });

  test('reports an answer Discord refused instead of throwing', async () => {
    api.reply(() => ({ status: 204 }));
    const { interaction } = commandInteraction('discorads', 'disable', { refuse: true });

    const result = await handleInteraction(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'DELIVERY_FAILED' } });
  });
});
