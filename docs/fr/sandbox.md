---
ref: sandbox
permalink: /fr/sandbox/
title: Bac à sable
description: Construisez et testez votre intégration avec des pubs d'exemple. Rien n'est facturé, aucun annonceur n'est concerné.
---

## Deux sortes de clés

| Clé | Commence par | Ce qu'elle renvoie |
| --- | --- | --- |
| Test | `da_test_` | Une pub d'exemple, sauf si les pubs sont coupées sur le serveur |
| Réelle | `da_live_` | De vraies pubs, sur les serveurs où elles ne sont pas désactivées |

Les données de test et les données réelles sont séparées.

> Un serveur a un [interrupteur]({{ '/fr/server-off-switch/' | relative_url }}) pour les clés de test et un autre pour les clés réelles. Désactiver les pubs avec une clé de test laisse les vraies pubs actives, et inversement.
{: .note}

## Reconnaître une pub de test

Chaque pub de test le dit, à deux endroits :

- Le pied du message indique **DiscorAds sandbox**. C'est DiscorAds qui l'ajoute, il ne peut donc pas être omis.
- `result.data.sandbox` vaut `true`.

```ts
const result = await discorads.guild(guildId).requestAd();
if (result.success && result.data.sandbox) {
  console.log('Pub d\'exemple : aucun clic n\'est payé.');
}
```

## Savoir dans quel mode est une clé

```ts
const me = await discorads.me();
if (me.success) console.log(me.data.name, me.data.mode);
```

> Gardez la clé réelle hors de votre bot de développement. Un clic sur une vraie pub est facturé à un annonceur.
{: .warning}
