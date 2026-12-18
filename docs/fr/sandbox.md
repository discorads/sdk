---
ref: sandbox
permalink: /fr/sandbox/
title: Bac à sable
description: Construisez et testez votre intégration avec des pubs d'exemple. Rien n'est facturé et aucun annonceur n'est concerné.
---

## Clés de test et clés live

| Clé | Préfixe | `me().mode` | Ce que renvoie `requestAd()` |
| --- | --- | --- | --- |
| Test | `da_test_` | `'test'` | Une pub d'exemple, sauf si les pubs sont coupées sur le serveur |
| Live | `da_live_` | `'live'` | De vraies pubs, sur les serveurs où elles ne sont pas désactivées |

Les données de test et les données live sont séparées.

> Un serveur a un [interrupteur]({{ '/fr/server-off-switch/' | relative_url }}) pour les clés de test et un autre pour les clés live. Désactiver les pubs avec une clé de test laisse les vraies pubs actives, et inversement.
{: .note}

## Reconnaître une pub d'exemple

Une pub d'exemple le dit à deux endroits :

- Le pied du message indique **DiscorAds sandbox**. DiscorAds l'ajoute au message : il ne peut pas être omis.
- `result.data.sandbox` vaut `true`.

```ts
const result = await discorads.guild(guildId).requestAd();
if (result.success && result.data.sandbox) {
  console.log("Pub d'exemple : aucun clic n'est payé.");
}
```

Une pub d'exemple n'a pas d'`endsAt`, et les réponses d'une clé de test ne listent aucune pub terminée.

## Vérifier le mode d'une clé

```ts
const me = await discorads.me();
if (me.success) console.log(me.data.name, me.data.mode);
```

> Gardez la clé live hors de votre bot de développement. Un clic sur une vraie pub est facturé à un annonceur.
{: .warning}
