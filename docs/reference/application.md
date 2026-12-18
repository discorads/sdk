---
ref: application
permalink: /reference/application/
title: Application
description: The application an API key belongs to, returned by me().
---

```ts
import type { Application, ApplicationMode } from '@discorads/sdk';
```

| Property | Type | Description |
| --- | --- | --- |
| `id` | `string` | Identifier of the application |
| `name` | `string` | Name of the application |
| `mode` | `ApplicationMode` | `'test'` or `'live'` |

## ApplicationMode

```ts
type ApplicationMode = 'live' | 'test';
```

`'test'` for a key that starts with `da_test_` and returns sample ads, `'live'` for a key that starts with `da_live_` and returns real ads.
