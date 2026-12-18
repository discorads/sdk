---
ref: client
permalink: /fr/client/
title: Le client
description: Comment le SDK est organisé, ce qu'il garde en mémoire, et comment chaque appel se comporte sur le réseau.
---

## Deux niveaux

Le SDK expose deux classes. `DiscorAdsClient` couvre votre application ; `GuildClient` couvre un serveur Discord.

| Classe | Portée | Contient | Méthodes |
| --- | --- | --- | --- |
| [`DiscorAdsClient`]({{ '/fr/reference/discorads-client/' | relative_url }}) | Votre application | La clé d'API, les réglages réseau, un `GuildClient` par serveur | `guild()`, `me()` |
| [`GuildClient`]({{ '/fr/reference/guild-client/' | relative_url }}) | Un serveur | Le délai fixé par l'API, les pubs terminées à supprimer | `requestAd()`, `takeEndedAds()`, `get()`, `enable()`, `disable()` |

Vous ne construisez jamais un `GuildClient` vous-même. `discorads.guild(guildId)` le renvoie, et renvoie toujours la même instance pour le même serveur : ce qu'une partie de votre bot fait sur un serveur, les autres le voient.

```ts
const guild = discorads.guild(interaction.guildId);

guild === discorads.guild(interaction.guildId); // true
```

## Une instance par processus

Créez le client une fois, au démarrage du bot, et importez-le là où vous en avez besoin. Chaque instance garde sa propre mémoire :

- **Le délai.** La réponse à une demande de pub peut porter `retryAfterSeconds`, le temps avant la prochaine pub sur ce serveur : jusqu'à 60 secondes après une pub, 15 secondes quand il n'y en a pas. Jusque-là, `requestAd()` répond de mémoire avec la même raison, sans appeler l'API.
- **Les pubs terminées.** Les réponses à `requestAd()` listent les pubs dont le message doit être supprimé. Elles sont gardées jusqu'à ce que `takeEndedAds()` les remette.

Deux instances, ou deux processus comme les shards d'un gros bot, ne partagent pas cette mémoire. Cela reste correct : l'API applique elle-même le rythme et liste les pubs terminées à chaque processus qui demande pour le serveur. La mémoire n'économise que des appels.

## Des résultats plutôt que des exceptions

Aucune méthode du SDK ne lève d'exception, et aucune promesse qu'il renvoie n'est rejetée. Chacune se résout en `Result`, une union que l'on affine sur `success` :

```ts
type Result<T> =
  | { success: true; data: T }
  | { success: false; error: SdkError };
```

```ts
const result = await discorads.guild(guildId).requestAd();

if (!result.success) {
  console.debug(result.error.code, result.error.retryAfterSeconds);
  return;
}
result.data.message; // affiné en Ad
```

`error.code` appartient à une liste fermée de codes : un `switch` sur lui est exhaustif. Ne pas recevoir de pub est une issue normale, pas une erreur : [Quand il n'y a pas de pub]({{ '/fr/no-ad/' | relative_url }}) liste ces cas, et [Result et codes d'erreur]({{ '/fr/reference/result/' | relative_url }}) liste tous les codes.

## Délais et relances

Chaque requête est abandonnée au bout de `timeoutMs`, 2000 ms par défaut. Une requête qui peut être répétée sans effet est retentée une fois après une erreur réseau, un délai dépassé ou une réponse `5xx` :

| Appel | Répété une fois | Attente maximale |
| --- | --- | --- |
| `requestAd()` | Non : une seconde tentative pourrait réserver une seconde pub | `timeoutMs` |
| `me()`, `get()`, `enable()`, `disable()` | Oui | 2 × `timeoutMs` |
| `Ad.confirm()`, `EndedAd.confirmRemoved()` | Oui | 2 × `timeoutMs` |

Les autres échecs sont renvoyés aussitôt : une réponse `4xx` n'est jamais retentée.

## Validation

Le SDK vérifie ce qui passe sur le réseau, dans les deux sens :

- Un corps qui ne correspond pas à ce que la route accepte échoue avec `INVALID_REQUEST`, et aucune requête n'est envoyée.
- Une réponse qui ne correspond pas à ce que la route renvoie échoue avec `INVALID_RESPONSE`.
- Un texte du contexte de serveur plus long que ce que l'API accepte est coupé avant l'envoi, sans couper un caractère : 16 caractères pour la langue, 100 pour le nom, 1000 pour la description.

## Tester votre bot

Les options `fetch` et `baseUrl` remplacent la couche réseau. Pointez-les vers un serveur local, ou passez une fonction qui répond comme l'API :

```ts
const discorads = new DiscorAdsClient({
  apiKey: 'da_test_local',
  fetch: async () => Response.json({ ad: null, reason: 'NO_FILL', retryAfterSeconds: 15 }),
});
```

Pour tester contre la vraie API, utilisez une clé de test : voir [Bac à sable]({{ '/fr/sandbox/' | relative_url }}).

## La vie d'une pub

1. **Demander.** `requestAd()` envoie ce que votre bot sait du serveur et renvoie une `Ad`, ou la raison pour laquelle il n'y en a pas.
2. **Poster.** Votre bot poste `ad.message` sans le modifier, dans un message à part.
3. **Confirmer.** `ad.confirm()` indique à DiscorAds où se trouve le message. Une pub non confirmée dans les deux minutes est annulée et son budget revient à l'annonceur.
4. **Fin.** À `ad.endsAt`, la pub se termine et ses clics ne sont plus payés.
5. **Supprimer.** Les réponses suivantes pour ce serveur la listent comme terminée. Votre bot supprime le message, puis appelle `confirmRemoved()`.
{: .steps}

`sendAd()`, dans `@discorads/sdk/discordjs`, exécute les trois premières étapes, et la dernière en arrière-plan. [Afficher une pub]({{ '/fr/show-an-ad/' | relative_url }}) détaille chaque appel.
