---
ref: display-rules
permalink: /display-rules/
title: Display rules
description: Five rules keep ads fair for members. The API and the SDK enforce most of them.
---

## The rules

1. **Off when a server says so.** A server administrator can turn sponsored messages off at any time, and back on.
2. **Always labelled.** Every ad carries the mention **Sponsored**, or **Sponsorisé** on French-speaking servers.
3. **After your answer, never inside it.** The ad is its own message, posted once your bot has answered.
4. **Never in private messages, never in age-restricted channels.**
5. **At most one ad a minute per server.**
{: .steps}

## Who enforces what

| Rule | Enforced by |
| --- | --- |
| Off switch | The API |
| Label | The API, inside the message |
| Separate message | Your bot; `sendAd()` posts a follow-up |
| No private messages | Your bot: call `requestAd()` for a server only. `sendAd()` refuses outside a server |
| No age-restricted channel | The SDK, when you pass `nsfw`. `sendAd()` reads it from the channel |
| One ad a minute | The API, and the memory of the `GuildClient` |

## No member data

The SDK sends the server identifier, its locale, name, description and member count, and nothing about the people in it: no user identifier, no message content, no member list.

> An application that edits the label away or posts ads in private messages is turned off.
{: .danger}
