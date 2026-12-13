import type { CommandMessages } from './index.js';

/** The command's texts in English. */
export const en: CommandMessages = {
  footer: 'DiscorAds · Sponsored messages for Discord bots',
  statusOn: {
    title: 'Sponsored messages are on',
    body: 'Run `/discorads disable` to turn them off for this server.',
  },
  statusOff: (since) => ({
    title: 'Sponsored messages are off',
    body: `${since ? `Turned off on ${since}. ` : ''}Run \`/discorads enable\` to turn them back on.`,
  }),
  enabled: {
    title: 'Sponsored messages are back on',
    body: 'Run `/discorads disable` to turn them off at any time.',
  },
  disabled: {
    title: 'Sponsored messages are off',
    body: 'This server no longer receives sponsored messages. Run `/discorads enable` to turn them back on.',
  },
  failed: {
    title: 'DiscorAds could not be reached',
    body: 'Nothing was changed. Try again in a moment.',
  },
};
