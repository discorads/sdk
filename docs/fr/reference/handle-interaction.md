---
ref: handle-interaction
permalink: /fr/reference/handle-interaction/
title: handleInteraction()
description: Répond à /discorads. initialize() l'appelle pour vous ; appelez-la vous-même seulement si vous routez les interactions sans initialize().
---

```ts
import { handleInteraction } from '@discorads/sdk/discordjs';
```

```ts
handleInteraction(discorads: DiscorAdsClient, interaction: Interaction): Promise<Result<boolean>>
```

| Résultat | Sens |
| --- | --- |
| `{ success: true, data: true }` | L'interaction était `/discorads` sur un serveur, et elle a reçu sa réponse |
| `{ success: true, data: false }` | Toute autre interaction : rien n'a été fait |
| `{ success: false }` avec `DELIVERY_FAILED` | Discord a refusé la réponse |

La réponse est une carte en Components V2, visible du seul membre, en anglais ou en français selon la langue du membre.

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  const handled = await handleInteraction(discorads, interaction);
  if (handled.success && handled.data) return;
  // vos propres commandes
});
```
