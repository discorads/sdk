import type { CommandMessages } from './index.js';

/** The command's texts in French. */
export const fr: CommandMessages = {
  footer: 'DiscorAds · Messages sponsorisés pour bots Discord',
  statusOn: {
    title: 'Les messages sponsorisés sont activés',
    body: 'Lancez `/discorads disable` pour les désactiver sur ce serveur.',
  },
  statusOff: (since) => ({
    title: 'Les messages sponsorisés sont désactivés',
    body: `${since ? `Désactivés le ${since}. ` : ''}Lancez \`/discorads enable\` pour les réactiver.`,
  }),
  enabled: {
    title: 'Les messages sponsorisés sont réactivés',
    body: 'Lancez `/discorads disable` pour les désactiver à tout moment.',
  },
  disabled: {
    title: 'Les messages sponsorisés sont désactivés',
    body: 'Ce serveur ne reçoit plus de messages sponsorisés. Lancez `/discorads enable` pour les réactiver.',
  },
  failed: {
    title: 'DiscorAds est injoignable',
    body: "Rien n'a été modifié. Réessayez dans un instant.",
  },
};
