import type {
  InteractionEditReplyOptions,
  InteractionReplyOptions,
  MessageCreateOptions,
} from 'discord.js';
import { MessageFlags } from 'discord.js';
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from 'vitest';
import { type ApiServer, startApiServer } from '../../tests/support/api-server.js';
import {
  answeredInteraction,
  commandInteraction,
  selectInteraction,
} from '../../tests/support/discord-interactions.js';
import { AD, ENDED_AD } from '../../tests/support/fixtures.js';
import { type AdMessage, DiscorAdsClient } from '../index.js';
import { sendAd } from './index.js';

let api: ApiServer;
let client: DiscorAdsClient;

beforeEach(async () => {
  api = await startApiServer();
  client = new DiscorAdsClient({ apiKey: 'da_test_key', baseUrl: api.baseUrl, timeoutMs: 300 });
});

afterEach(async () => {
  await api.close();
});

describe('sending an ad after an interaction', () => {
  test('posts the ad as a follow-up and confirms where it went', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toEqual({
      success: true,
      data: { messageId: 'message_1', channelId: 'channel_1' },
    });
    expect(recorded.followUps).toEqual([AD.message]);
    expect(api.requests.map((request) => [request.path, request.body])).toEqual([
      [
        '/sdk/v1/guilds/guild_1/ads',
        { locale: 'fr', name: 'Quiz Night', description: 'Trivia every Friday', memberCount: 1234 },
      ],
      ['/sdk/v1/ads/ad_1', { status: 'delivered', messageId: 'message_1', channelId: 'channel_1' }],
    ]);
  });

  test.each([
    ['a slash command', () => commandInteraction('quiz', 'start')],
    ['a component of the bot', () => selectInteraction('quiz-answer')],
  ])('shows the ad to the member alone after %s when asked to', async (_, answered) => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answered();

    const result = await sendAd(client, interaction, { ephemeral: true });

    expect(result).toEqual({
      success: true,
      data: { messageId: 'message_1', channelId: 'channel_1' },
    });
    expect(recorded.followUps).toEqual([{ ...AD.message, flags: MessageFlags.Ephemeral }]);
    expect(api.requests.at(-1)).toMatchObject({
      path: '/sdk/v1/ads/ad_1',
      body: { status: 'delivered', messageId: 'message_1', channelId: 'channel_1' },
    });
  });

  test('shows the ad to the whole channel when the option is off', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = commandInteraction('quiz', 'start');

    await sendAd(client, interaction, { ephemeral: false });

    expect(recorded.followUps).toEqual([AD.message]);
  });

  test('still asks for an ad with the server locale when discord.js has not cached the server', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answeredInteraction({ guild: null, guildLocale: 'de' });

    const result = await sendAd(client, interaction);

    expect(result.success).toBe(true);
    expect(recorded.followUps).toEqual([AD.message]);
    expect(api.requests[0]?.body).toEqual({ locale: 'de' });
  });

  test('posts nothing when there is no ad', async () => {
    api.reply(() => ({ body: { ad: null, reason: 'NO_FILL' } }));
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'NO_FILL' } });
    expect(recorded.followUps).toEqual([]);
  });

  test('asks for nothing outside a server', async () => {
    const { interaction } = answeredInteraction({ guildId: null });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toEqual([]);
  });

  test('asks for nothing in an age-restricted channel', async () => {
    const { interaction } = answeredInteraction({ nsfw: true });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'CHANNEL_NOT_ELIGIBLE' } });
    expect(api.requests).toEqual([]);
  });

  test('reports a message Discord refused, without confirming it', async () => {
    api.reply(() => ({ body: { ad: AD } }));
    const { interaction } = answeredInteraction({ refuse: true });

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'DELIVERY_FAILED' } });
    expect(api.requests.map((request) => request.path)).toEqual(['/sdk/v1/guilds/guild_1/ads']);
  });

  test('reports a confirmation the API refused', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 404 },
    );
    const { interaction } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'NOT_FOUND' } });
  });
});

describe('deleting the ads that ended', () => {
  const ENDED_ROUTE = '/channels/channel_0/messages/message_0';

  function answerWith(answer: Record<string, unknown>, removedStatus = 204) {
    api.reply((request) =>
      reportOf(request) === 'ad_0 removed'
        ? { status: removedStatus }
        : request.path.endsWith('/ads')
          ? { body: { ...answer, endedAds: [ENDED_AD] } }
          : { status: 204 },
    );
  }

  function reportOf(request: { method: string; path: string; body?: unknown }): string {
    const status = (request.body as { status?: string } | undefined)?.status;
    return `${request.path.split('/').at(-1)} ${status}`;
  }

  function apiPaths(): string[] {
    return api.requests.map((request) => request.path);
  }

  function reports(): string[] {
    return api.requests.filter((request) => request.method === 'PATCH').map(reportOf);
  }

  function removedPaths(): string[] {
    return reports().filter((report) => report.endsWith(' removed'));
  }

  test('deletes the message of an ended ad and reports it, beside the new ad', async () => {
    answerWith({ ad: AD });
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result.success).toBe(true);
    expect(recorded.followUps).toEqual([AD.message]);
    await vi.waitFor(() => expect(removedPaths()).toEqual(['ad_0 removed']));
    expect(recorded.deleted).toEqual([ENDED_ROUTE]);
  });

  test('deletes the message of an ended ad when there is no ad to post', async () => {
    answerWith({ ad: null, reason: 'GUILD_NOT_ENABLED' });
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toMatchObject({ success: false, error: { code: 'GUILD_NOT_ENABLED' } });
    expect(recorded.followUps).toEqual([]);
    await vi.waitFor(() => expect(removedPaths()).toEqual(['ad_0 removed']));
    expect(recorded.deleted).toEqual([ENDED_ROUTE]);
  });

  test('posts the new ad without waiting for Discord to delete the old one', async () => {
    answerWith({ ad: AD });
    const { interaction, recorded } = answeredInteraction({ deleteHangs: true });

    const result = await sendAd(client, interaction);

    expect(result.success).toBe(true);
    expect(recorded.followUps).toEqual([AD.message]);
    expect(removedPaths()).toEqual([]);
  });

  test('reports a message someone already deleted as removed', async () => {
    answerWith({ ad: null, reason: 'NO_FILL' });
    const { interaction } = answeredInteraction({ deleteError: { code: 10008, status: 404 } });

    await sendAd(client, interaction);

    await vi.waitFor(() => expect(removedPaths()).toEqual(['ad_0 removed']));
  });

  test('reports a message whose channel was deleted as removed', async () => {
    answerWith({ ad: null, reason: 'NO_FILL' });
    const { interaction } = answeredInteraction({ deleteError: { code: 10003, status: 404 } });

    await sendAd(client, interaction);

    await vi.waitFor(() => expect(removedPaths()).toEqual(['ad_0 removed']));
  });

  test.each([
    ['the bot lacks a permission', 50013],
    ['the bot cannot see the channel', 50001],
  ])(
    'reports the message impossible to remove and still posts the new ad when %s',
    async (_, code) => {
      answerWith({ ad: AD });
      const { interaction, recorded } = answeredInteraction({ deleteError: { code, status: 403 } });

      const result = await sendAd(client, interaction);

      expect(result.success).toBe(true);
      expect(recorded.followUps).toEqual([AD.message]);
      await vi.waitFor(() => expect(reports()).toContain('ad_0 removal_failed'));
      expect(removedPaths()).toEqual([]);
    },
  );

  test.each([
    ['Discord limits the bot', { code: 0, status: 429 }],
    ['Discord fails', { code: 0, status: 500 }],
  ])('reports nothing when %s, so the ad is listed again', async (_, error) => {
    answerWith({ ad: null, reason: 'NO_FILL' });
    const { interaction, recorded } = answeredInteraction({ deleteError: error });

    await sendAd(client, interaction);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(recorded.deleted).toEqual([]);
    expect(apiPaths()).toEqual(['/sdk/v1/guilds/guild_1/ads']);
  });

  test('still posts the new ad when the API cannot record the deletion', async () => {
    answerWith({ ad: AD }, 500);
    const { interaction, recorded } = answeredInteraction();

    const result = await sendAd(client, interaction);

    expect(result).toEqual({
      success: true,
      data: { messageId: 'message_1', channelId: 'channel_1' },
    });
    await vi.waitFor(() => expect(removedPaths()).toHaveLength(2));
    expect(recorded.deleted).toEqual([ENDED_ROUTE]);
  });

  test('deletes nothing when the API sends no ended ad', async () => {
    api.reply((request) =>
      request.path.endsWith('/ads') ? { body: { ad: AD } } : { status: 204 },
    );
    const { interaction, recorded } = answeredInteraction();

    await sendAd(client, interaction);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(recorded.deleted).toEqual([]);
    expect(removedPaths()).toEqual([]);
  });
});

describe('the message of an ad', () => {
  test('is taken as it is by the discord.js calls that post a message', () => {
    expectTypeOf<AdMessage>().toExtend<InteractionReplyOptions>();
    expectTypeOf<AdMessage>().toExtend<InteractionEditReplyOptions>();
    expectTypeOf<AdMessage>().toExtend<MessageCreateOptions>();
  });
});
