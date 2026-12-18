---
ref: application
permalink: /fr/reference/application/
title: Application
description: L'application à laquelle appartient une clé d'API, renvoyée par me().
---

```ts
import type { Application, ApplicationMode } from '@discorads/sdk';
```

| Propriété | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifiant de l'application |
| `name` | `string` | Nom de l'application |
| `mode` | `ApplicationMode` | `'test'` ou `'live'` |

## ApplicationMode

```ts
type ApplicationMode = 'live' | 'test';
```

`'test'` pour une clé qui commence par `da_test_` et renvoie des pubs d'exemple, `'live'` pour une clé qui commence par `da_live_` et renvoie de vraies pubs.
