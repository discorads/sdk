import type { CommandMessages } from './index.js';

/** The setup command's texts in English. */
export const en: CommandMessages = {
  footer: 'DiscorAds · Sponsored messages for Discord bots',
  topicsPlaceholder: 'Topics of this server',
  pickTopics: (language) => ({
    title: 'Set up sponsored messages',
    body: `**Language:** ${language}\nPick the topics that describe this server. Sponsored messages are matched on them, never on your members.`,
  }),
  alreadyOn: (language, topics, chosenLanguage) => ({
    title: 'Sponsored messages are already on',
    body: `**Language:** ${language}\n**Topics picked:** ${topics}\nYour topics are selected below. Change them to update this server; its language will be set to ${chosenLanguage}.`,
  }),
  enabled: (language, topics) => ({
    title: 'Sponsored messages are on',
    body: `**Language:** ${language}\n**Topics picked:** ${topics}\nRun \`/discorads disable\` to stop them at any time.`,
  }),
  disabled: {
    title: 'Sponsored messages are off',
    body: 'This server no longer receives sponsored messages. Run `/discorads setup` to turn them back on.',
  },
  statusOn: (language, topics) => ({
    title: 'Sponsored messages are on',
    body: `**Language:** ${language}\n**Topics picked:** ${topics}`,
  }),
  statusOff: {
    title: 'Sponsored messages are off',
    body: 'Run `/discorads setup` to turn them on for this server.',
  },
  failed: {
    title: 'DiscorAds could not be reached',
    body: 'Nothing was changed. Try again in a moment.',
  },
};
