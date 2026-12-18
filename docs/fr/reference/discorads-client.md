---
ref: discorads-client
permalink: /fr/reference/discorads-client/
redirect_from: /fr/sdk-reference/
title: DiscorAdsClient
description: Point d'entrée du SDK. Garde la clé d'API et les réglages réseau, et donne accès aux pubs et à l'interrupteur de chaque serveur.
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

## Propriétés

| Propriété | Type | Ce qu'elle porte |
| --- | --- | --- |
| `ads` | [`Ads`]({{ '/fr/reference/ads/' | relative_url }}) | `request(guildId)` demande une pub, `takeEnded(guildId)` remet les pubs terminées |
| `guilds` | [`Guilds`]({{ '/fr/reference/guilds/' | relative_url }}) | `get`, `disable` et `enable` lisent et basculent l'interrupteur d'un serveur |

Chaque appel prend l'identifiant du serveur qu'il concerne, par exemple `interaction.guildId`. Le client garde, par serveur, le délai fixé par l'API et les pubs terminées, pendant toute sa vie : ils valent pour tous les appelants, donc créez un seul `DiscorAdsClient` par processus.

```ts
const result = await discorads.ads.request(interaction.guildId);
await discorads.guilds.disable(interaction.guildId);
```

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
