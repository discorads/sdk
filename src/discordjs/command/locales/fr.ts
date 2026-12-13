import type { CommandMessages } from './index.js';

/** The setup command's texts in French. */
export const fr: CommandMessages = {
  footer: 'DiscorAds · Messages sponsorisés pour bots Discord',
  topicsPlaceholder: 'Thèmes de ce serveur',
  pickTopics: (language) => ({
    title: 'Configurer les messages sponsorisés',
    body: `**Langue :** ${language}\nChoisissez les thèmes qui décrivent ce serveur. Les messages sponsorisés sont choisis selon eux, jamais selon vos membres.`,
  }),
  alreadyOn: (language, topics, chosenLanguage) => ({
    title: 'Les messages sponsorisés sont déjà activés',
    body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}\nVos thèmes sont sélectionnés ci-dessous. Modifiez-les pour mettre ce serveur à jour ; sa langue deviendra ${chosenLanguage}.`,
  }),
  enabled: (language, topics) => ({
    title: 'Les messages sponsorisés sont activés',
    body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}\nLancez \`/discorads disable\` pour les arrêter à tout moment.`,
  }),
  disabled: {
    title: 'Les messages sponsorisés sont désactivés',
    body: 'Ce serveur ne reçoit plus de messages sponsorisés. Lancez `/discorads setup` pour les réactiver.',
  },
  statusOn: (language, topics) => ({
    title: 'Les messages sponsorisés sont activés',
    body: `**Langue :** ${language}\n**Thèmes choisis :** ${topics}`,
  }),
  statusOff: {
    title: 'Les messages sponsorisés sont désactivés',
    body: 'Lancez `/discorads setup` pour les activer sur ce serveur.',
  },
  failed: {
    title: 'DiscorAds est injoignable',
    body: "Rien n'a été modifié. Réessayez dans un instant.",
  },
};
