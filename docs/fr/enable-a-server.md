---
ref: enable-a-server
permalink: /fr/enable-a-server/
title: Activer un serveur
description: Aucune pub ne s'affiche sur un serveur tant qu'un de ses administrateurs n'a pas dit oui.
---

## Ce que choisit l'administrateur

- **La langue** de la communauté : `en`, `fr`, `es`, `de` ou `it`.
- **Les thèmes** qui la décrivent, pris dans la liste DiscorAds.

Les annonceurs sont associés au serveur sur ces deux réponses. Aucune donnée sur les membres n'est envoyée.

## Lister les thèmes

```ts
const tags = await discorads.tags();
if (tags.success) {
  for (const tag of tags.data) console.log(tag.id, tag.name);
}
```

## Activer le serveur

Appelez ceci depuis une commande réservée aux membres qui ont la permission **Gérer le serveur**.

```ts
const result = await discorads.guild(interaction.guildId).enable({
  language: 'fr',
  tagIds: ['tag_gaming', 'tag_esports'],
});
```

Rappeler `enable()` met à jour les réglages. Aucun doublon n'est créé.

> Limitez la commande avec `setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)` pour que les membres ordinaires ne puissent pas la lancer.
{: .tip}

## Lire ou désactiver

```ts
const guild = discorads.guild(interaction.guildId);

const state = await guild.get();
await guild.disable();
```

Après `disable()`, `requestAd()` répond `GUILD_NOT_ENABLED` pour ce serveur.
