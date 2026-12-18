---
ref: discorads-client
permalink: /fr/reference/discorads-client/
redirect_from: /fr/sdk-reference/
title: DiscorAdsClient
description: Point d'entrée du SDK. Garde la clé d'API et les réglages réseau, et remet un GuildClient par serveur.
---

```ts
import { DiscorAdsClient } from '@discorads/sdk';
```

## Constructeur

```ts
new DiscorAdsClient(options: DiscorAdsClientOptions)
```

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `apiKey` | `string | undefined` | obligatoire | Clé d'API de votre application, `da_test_…` ou `da_live_…` |
| `baseUrl` | `string` | `'https://api.discorads.com'` | Adresse de l'API. Les barres obliques finales sont retirées |
| `timeoutMs` | `number` | `2000` | Délai au bout duquel une requête est abandonnée, en millisecondes |
| `fetch` | `typeof fetch` | `globalThis.fetch` | Fonction qui envoie les requêtes, pour remplacer le réseau dans les tests |

Le constructeur n'envoie aucune requête et ne lève jamais d'exception. `apiKey` accepte `undefined` pour que `process.env.DISCORADS_API_KEY` puisse être passé tel quel : chaque appel échoue alors avec `INVALID_API_KEY`, sans toucher le réseau.

```ts
const discorads = new DiscorAdsClient({
  apiKey: process.env.DISCORADS_API_KEY,
  timeoutMs: 1500,
});
```

## guild()

```ts
guild(guildId: string): GuildClient
```

Renvoie le client d'un serveur Discord.

| Paramètre | Type | Description |
| --- | --- | --- |
| `guildId` | `string` | Identifiant du serveur, par exemple `interaction.guildId` |

Le même `guildId` renvoie toujours la même instance, pendant toute la vie du `DiscorAdsClient`. Le délai fixé par l'API et les pubs terminées d'un serveur valent donc pour tous les appelants. L'appel est synchrone et n'envoie aucune requête.

```ts
const guild = discorads.guild(interaction.guildId);
```

Renvoie un [`GuildClient`]({{ '/fr/reference/guild-client/' | relative_url }}).

## me()

```ts
me(): Promise<Result<Application>>
```

Renvoie l'application à laquelle appartient la clé d'API, et indique s'il s'agit d'une clé de test ou d'une clé live. Servez-vous-en pour vérifier la clé au démarrage du bot.

- **Route :** `GET /sdk/v1/me`
- **Répété une fois :** oui, après une erreur réseau, un délai dépassé ou une réponse `5xx`.
- **Échoue avec :** `INVALID_API_KEY` quand la clé est absente ou fausse, `APPLICATION_DISABLED` quand l'application est désactivée, ou l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

```ts
const me = await discorads.me();
if (me.success && me.data.mode === 'live') {
  console.log(`Vraies pubs pour ${me.data.name}`);
}
```

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) d'[`Application`]({{ '/fr/reference/types/' | relative_url }}#application).
