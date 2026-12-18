---
ref: guilds
permalink: /fr/reference/guilds/
title: discorads.guilds
description: L'interrupteur de chaque serveur - le lire, désactiver et réactiver les messages sponsorisés. Accessible par discorads.guilds.
---

```ts
await discorads.guilds.disable(guildId);
```

`discorads.guilds` est créé par le [`DiscorAdsClient`]({{ '/fr/reference/discorads-client/' | relative_url }}) : vous ne le construisez jamais. Chaque appel prend l'identifiant du serveur qu'il concerne. La commande `/discorads` de l'[adaptateur discord.js]({{ '/fr/reference/discordjs/' | relative_url }}) l'appelle pour vous ; appelez-le vous-même depuis votre propre commande ou votre tableau de bord.

## get()

```ts
get(guildId: string): Promise<Result<Guild>>
```

Indique si les messages sponsorisés sont activés sur un serveur, et depuis quand ils sont désactivés.

- **Route :** `GET /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

Un serveur que DiscorAds n'a jamais vu est lu comme activé : `{ enabled: true, disabledAt: null }`. Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) de [`Guild`]({{ '/fr/reference/types/' | relative_url }}#guild).

## disable()

```ts
disable(guildId: string): Promise<Result<void>>
```

Désactive les messages sponsorisés sur un serveur. Dès lors, l'API répond à `ads.request()` pour ce serveur avec `GUILD_NOT_ENABLED`.

- **Route :** `DELETE /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui. Désactiver un serveur déjà désactivé ne change rien.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

## enable()

```ts
enable(guildId: string): Promise<Result<Guild>>
```

Réactive les messages sponsorisés sur un serveur, et efface le délai que le SDK gardait pour lui : le prochain `ads.request()` atteint l'API.

- **Route :** `PUT /sdk/v1/guilds/:guildId`
- **Répété une fois :** oui. Réactiver un serveur déjà activé ne change rien.
- **Échoue avec :** l'un des [codes que tout appel peut renvoyer]({{ '/fr/reference/result/' | relative_url }}#codes-que-tout-appel-peut-renvoyer).

Se résout en [`Result`]({{ '/fr/reference/result/' | relative_url }}) du nouvel état, un [`Guild`]({{ '/fr/reference/types/' | relative_url }}#guild).

> L'interrupteur d'un serveur est distinct pour les clés de test et les clés live. Voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).
{: .note}
