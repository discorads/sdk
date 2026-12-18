# RULE : La référence du SDK se calque sur la doc d'un produit, pas sur une référence d'API REST

## Contexte

Le 2026-12-18, Nolan a demandé de réarranger la section « API reference » du site de doc : une liste
à plat qui mélangeait `DiscorAdsClient`, `discorads.ads`, « Result et codes d'erreur », l'adaptateur
discord.js, l'API HTTP et le journal des versions.

## Erreur commise

J'ai d'abord seulement regroupé les entrées, puis je les ai renommées en noms communs (« Client »,
« Erreurs », « Publicités ») en prenant pour modèle les références REST de Stripe et de Resend.
Nolan a corrigé deux fois : ces pages décrivent des routes (du Swagger), pas un paquet. Le modèle
attendu était la doc d'un produit comme discord.js ou Stripe.

## Cause racine

J'ai cherché « comment de vraies docs nomment leur référence » sur la première référence venue,
sans vérifier qu'elle documentait la même chose que nous : un paquet qu'on importe.

## Règle à appliquer

1. Avant de toucher à la structure de la doc, nommer le modèle et vérifier qu'il documente la même
   chose : un paquet → la référence d'un paquet (discord.js : Classes, Functions, Types,
   Variables) ; des guides → les guides produit de Stripe, nommés par tâche.
2. Dans la référence, chaque entrée porte le nom exact du symbole importé ou appelé
   (`DiscorAdsClient`, `Ads`, `initialize()`), rangée par point d'entrée puis par nature. Jamais un
   chemin sur une instance (`discorads.ads`) ni un intitulé de section (« Result et codes
   d'erreur »).
3. Les guides (« Démarrer », « Fondamentaux ») restent nommés par tâche, en langue naturelle.
4. Montrer la structure retenue à Nolan, avec le modèle cité, avant de découper des pages.

## Exemple

- ❌ **Avant (incorrect)** : « Client, Erreurs, Publicités, Serveurs », d'après la référence REST
  de Stripe.
- ✅ **Après (correct)** : groupe `@discorads/sdk` → Classes `DiscorAdsClient`, `Ads`, `Guilds` ;
  Types `Result`, `Ad`, `Guild`, `Application`, d'après la référence de discord.js.
