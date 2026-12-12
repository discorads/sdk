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
| `tags()` | `Result<Tag[]>` | Lister les thèmes |

## GuildClient

| Méthode | Renvoie | Rôle |
| --- | --- | --- |
| `enable(settings)` | `Result<Guild>` | Activer les pubs ou mettre à jour les réglages |
| `get()` | `Result<Guild>` | Lire les réglages |
| `disable()` | `Result<void>` | Désactiver les pubs |
| `requestAd(options?)` | `Result<Ad>` | Demander une pub à poster |

`requestAd` accepte `{ nsfw?: boolean }`.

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
  confirm(delivery: AdDelivery): Promise<Result<void>>;
}

interface AdMessage {
  embeds: Record<string, unknown>[];
  components: Record<string, unknown>[];
}

interface AdDelivery {
  messageId: string;
  channelId: string;
}

interface GuildSettings {
  language: 'en' | 'fr' | 'es' | 'de' | 'it';
  tagIds: string[];
}

interface Guild extends GuildSettings {
  guildId: string;
  enabled: boolean;
}

interface Application {
  id: string;
  name: string;
  mode: 'live' | 'test';
}

interface Tag {
  id: string;
  name: string;
}
```

## Relances et délais

- Chaque appel abandonne au bout de `timeoutMs`.
- Les appels qui peuvent être répétés sans risque sont retentés une fois après une erreur réseau, un délai dépassé ou une erreur du serveur.
- `requestAd()` n'est jamais répété : une seconde tentative pourrait réserver une seconde pub.
