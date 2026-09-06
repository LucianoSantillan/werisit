# Werisit

Werisit is a household inventory app: people photograph the things they own, file them into
places in their home, and later find them again. This file is the project's glossary — what
words mean here, and which words to avoid because they blur a distinction that matters.

It is a glossary and nothing else. No implementation details, no decisions, no plans.

## The domain

**Item**:
A single physical object a household owns and wants to find again.
_Avoid_: Product, thing, object, asset

**Space**:
A named place inside the home where Items live — a room, a shelf, a box.
_Avoid_: Location, container, category, folder

**Household**:
The group of people who share one inventory. Membership, not residence, defines it.
_Avoid_: Family, account, team, group

**Retired**:
The state of an Item that has left circulation without leaving the inventory — lent out,
stored away, used up. It is a state of the Item, never a deletion.
_Avoid_: Archived, deleted, inactive, disabled

## Product shape

These two words name the distinction that governs how Werisit can be sold, and they are the
reason the rest of this section exists.

**Catalogue**:
A product that is built once and then consulted. Nothing changes inside it unless the user
acts, so the user must remember it exists. Werisit is a Catalogue today.
_Avoid_: Database, list, archive

**Living record**:
A product that changes on its own and reaches out to the user — it produces something of
value in a month when the user did nothing. Expiries, warranties and lending would make
Werisit one.
_Avoid_: Active inventory, dynamic catalogue, tracker

**Value signal**:
The observable user action taken as the best available proxy for "the app delivered on its
promise". In Werisit it is a search, because searching means the person lost something,
remembered the app, and trusted it to find the item.
_Avoid_: Engagement, activity, KPI, north star metric

## Monetisation

**AI action**:
One billable call to the AI — analysing a photo, or running a semantic search. The unit the
user buys and spends.
_Avoid_: Credit, token, coin, point, query

> "Credit" is deliberately banned from user-facing text: an invented currency reads as
> opaque, while "you have 12 analyses left" states what was actually bought. The word may
> still appear in code and in internal discussion.

**Balance**:
How many AI actions a user has left. Server-authoritative.
_Avoid_: Credits, quota, allowance, tokens

**Grant**:
AI actions given rather than bought — chiefly the one-time allocation a new user starts with.
_Avoid_: Trial, free tier, freemium, demo

**Technical cap**:
An upper bound that exists because of an engineering constraint and applies to every user
regardless of what they paid. Distinct from a limit that exists to sell an upgrade — which
Werisit does not have.
_Avoid_: Limit, tier limit, plan limit, quota

**Entitlement**:
The RevenueCat concept of a purchase granting access to something. Historically it meant "has
an active subscription" in this codebase; that meaning is not the domain's.
_Avoid_: Subscription, premium, pro, paid tier
