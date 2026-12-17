/** An ad as the fake API returns it. */
export const AD = {
  id: 'ad_1',
  sandbox: false,
  message: { embeds: [{ title: 'Try Acme' }], components: [] },
};

/** An ad the fake API lists as ended, with the message the bot posted for it. */
export const ENDED_AD = { id: 'ad_0', messageId: 'message_0', channelId: 'channel_0' };
