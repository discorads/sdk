/** An ad as the fake API returns it. */
export const AD = {
  id: 'ad_1',
  sandbox: false,
  message: {
    embeds: [
      {
        color: 8477936,
        title: 'Try Acme',
        description: 'The fastest way to ship.',
        author: { name: 'Sponsored · Acme' },
        fields: [],
        footer: { text: 'acme.dev' },
      },
    ],
    components: [
      {
        type: 1,
        components: [
          { type: 2, style: 5, label: 'Learn more', url: 'https://discorads.com/c/ad_1' },
        ],
      },
    ],
  },
};

/** An ad the fake API lists as ended, with the message the bot posted for it. */
export const ENDED_AD = { id: 'ad_0', messageId: 'message_0', channelId: 'channel_0' };
