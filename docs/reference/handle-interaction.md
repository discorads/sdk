---
ref: handle-interaction
permalink: /reference/handle-interaction/
title: handleInteraction()
description: Answers /discorads. initialize() calls it for you; call it yourself only if you route interactions without initialize().
---

```ts
import { handleInteraction } from '@discorads/sdk/discordjs';
```

```ts
handleInteraction(discorads: DiscorAdsClient, interaction: Interaction): Promise<Result<boolean>>
```

| Result | Meaning |
| --- | --- |
| `{ success: true, data: true }` | The interaction was `/discorads` on a server, and it was answered |
| `{ success: true, data: false }` | Any other interaction: nothing was done |
| `{ success: false }` with `DELIVERY_FAILED` | Discord refused the answer |

The answer is a card in Components V2, visible to the member alone, in English or in French depending on the locale of the member.

```ts
client.on(Events.InteractionCreate, async (interaction) => {
  const handled = await handleInteraction(discorads, interaction);
  if (handled.success && handled.data) return;
  // your own commands
});
```
