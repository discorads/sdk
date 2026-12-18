---
ref: sdk-reference
permalink: /fr/sdk-reference/
title: Référence du SDK
description: Chaque classe, méthode et type exporté par le paquet.
---

## DiscorAdsClient

```ts
new DiscorAdsClient(options)
```

| Option | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `apiKey` | `string` | obligatoire | Clé de votre application |
| `baseUrl` | `string` | `https://api.discorads.com` | Adresse de l'API |
| `timeoutMs` | `number` | `2000` | Attente maximale par appel |
| `fetch` | `typeof fetch` | `fetch` global | Remplacement pour les tests |

| Méthode | Renvoie | Rôle |
| --- | --- | --- |
| `guild(guildId)` | `GuildClient` | Cibler un serveur |
| `me()` | `Result<Application>` | Vérifier la clé, lire le mode |

## GuildClient

| Méthode | Renvoie | Rôle |
| --- | --- | --- |
| `get()` | `Result<Guild>` | Savoir si les pubs sont activées |
| `disable()` | `Result<void>` | Désactiver les pubs |
| `enable()` | `Result<Guild>` | Réactiver les pubs |
| `requestAd(options?)` | `Result<Ad>` | Demander une pub à poster |
| `takeEndedAds()` | `EndedAd[]` | Les pubs terminées dont supprimer le message, chacune donnée une fois |

`requestAd` accepte `RequestAdOptions` : le contexte du serveur, envoyé à DiscorAds, et `nsfw`, qui reste dans le SDK. Un texte plus long que ce que l'API accepte est coupé avant l'envoi. Voir [Les serveurs et leur interrupteur]({{ '/fr/server-off-switch/' | relative_url }}).

`takeEndedAds` renvoie les pubs que l'API a listées comme terminées dans ses réponses à `requestAd`, avec ou sans pub à poster. Supprimez chaque message, puis appelez `confirmRemoved()`. Voir [Supprimer les pubs terminées]({{ '/fr/show-an-ad/' | relative_url }}).

## Result

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };

interface SdkError {
  code: ErrorCode;
  message: string;
  retryAfterSeconds?: number;
}
```

Les codes sont listés dans [Quand il n'y a pas de pub]({{ '/fr/no-ad/' | relative_url }}).

## Types

```ts
interface Ad {
  id: string;
  message: AdMessage;
  sandbox: boolean;
  endsAt?: string;
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

interface EndedAd extends AdDelivery {
  id: string;
  confirmRemoved(): Promise<Result<void>>;
}

interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

interface AdDelivery {
  messageId: string;
  channelId: string;
}

interface Guild {
  guildId: string;
  enabled: boolean;
  disabledAt: string | null;
}

interface GuildContext {
  locale?: string;
  name?: string;
  description?: string | null;
  memberCount?: number;
}

interface RequestAdOptions extends GuildContext {
  nsfw?: boolean;
}

interface Application {
  id: string;
  name: string;
  mode: 'live' | 'test';
}
```

## Aides discord.js

Importées depuis `@discorads/sdk/discordjs`.

| Export | Rôle |
| --- | --- |
| `sendAd(discorads, interaction)` | Demander une pub avec le contexte du serveur, la poster en suivi, la confirmer. Supprime les pubs terminées en arrière-plan. Renvoie `Result<AdDelivery>` |
| `initialize(discorads, client, options?)` | Enregistre `/discorads` dès que le client est prêt, en ne l'écrivant que s'il diffère, et y répond. Ne renvoie rien |
| `discoradsCommand` | La commande `/discorads`, pour un bot qui enregistre lui-même ses commandes : `status`, `enable`, `disable` |
| `handleInteraction(discorads, interaction)` | Répond à `/discorads`. Renvoie `Result<boolean>`, `false` pour toute autre interaction |

`initialize` accepte `InitializeOptions` :

| Option | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `registerCommand` | `boolean` | `true` | `false` quand votre bot enregistre lui-même `discoradsCommand` |
| `onCommandRegistration` | `(result: Result<CommandRegistration>) => void` | aucun | Appelé une fois l'enregistrement fait : `'created'`, `'updated'`, `'unchanged'`, ou `REGISTRATION_FAILED` |

## Relances et délais

- Chaque appel abandonne au bout de `timeoutMs`.
- Les appels qui peuvent être répétés sans risque sont retentés une fois après une erreur réseau, un délai dépassé ou une erreur du serveur.
- `requestAd()` n'est jamais répété : une seconde tentative pourrait réserver une seconde pub.
