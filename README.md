# Werisit

**Know where everything is.** Werisit is a home inventory app: take a photo of an item, let AI fill in its name, quantity and tags, and file it in a space (House › Kitchen › Pantry). Later, find it with a search written the way you'd ask a person.

[![Get it on Google Play](https://img.shields.io/badge/Google_Play-Werisit-414141?logo=googleplay)](https://play.google.com/store/apps/details?id=com.werisit.app)
![React Native](https://img.shields.io/badge/React_Native-Expo-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore_·_Functions_·_Auth-FFCA28?logo=firebase&logoColor=black)

<p align="center">
  <img src="docs/screenshots/spaces.png" width="200" alt="Spaces" />
  <img src="docs/screenshots/items.png" width="200" alt="Items inside a space" />
  <img src="docs/screenshots/ai-photo-fill.png" width="200" alt="AI fills the item form from a photo" />
  <img src="docs/screenshots/items-tools.png" width="200" alt="Items with photos and quantities" />
</p>

## Features

- **Nested spaces**: organise items in a tree of places (house › room › shelf › box) with breadcrumbs.
- **AI photo analysis**: one photo suggests the item's name, quantity and tags; the user reviews before saving.
- **Natural-language search**: describe what you're looking for and an LLM ranks your items, on top of the regular accent- and word-order-insensitive search.
- **Offline-first**: the app works without connection and syncs with Firestore when it's back.
- **Subscriptions**: paid AI actions with RevenueCat, entitlements kept in sync by a webhook.
- **Expiry reminders**: local notifications for items with an expiration date.
- **English and Spanish**, with every string going through i18n.

## Tech stack

| Area | Tools |
|---|---|
| App | React Native, Expo (Router), TypeScript, Legend State, Yup |
| Backend | Firebase: Firestore, Cloud Functions, Auth (Google Sign-In), Storage |
| AI | OpenAI (image analysis and search ranking, called only from Cloud Functions) |
| Payments | RevenueCat (Google Play Billing) |
| Quality | Jest, React Testing Library, Firebase Rules Unit Testing, Maestro (E2E), ESLint, Sentry |
| CI/CD | GitHub Actions |

## Architecture

```
app/              Expo Router screens
src/
  entities/       domain models and stores (item, space)
  features/       auth, sync, ai-analysis, subscription, notifications, …
  widgets/        composed UI blocks
  shared/         cross-cutting UI, hooks and libraries
functions/src/    Cloud Functions (AI endpoints, RevenueCat webhook, quotas)
firestore.rules   access rules, covered by emulator tests
```

- **Feature-sliced layers** with import boundaries enforced by `eslint-plugin-boundaries`.
- **Local state first**: Legend State observables persisted to AsyncStorage; a sync layer pushes and pulls changes to household-scoped Firestore paths.
- **Secrets stay on the server**: the app never holds the OpenAI key. AI calls go through Cloud Functions that check the user's entitlement and quota first.
- **Least-privilege data access**: Firestore and Storage rules limit every document and image to members of its household; subscription data can only be written by the backend.

## Testing and delivery

- **Unit and component tests** with Jest and React Testing Library.
- **Security rules tests** against the Firebase emulator.
- **Cloud Functions tests**.
- **End-to-end flows** with Maestro (create, edit, delete, search, purchase).
- **CI**: every pull request runs lint, type-check, unit, rules and functions tests.
- **CD**: merging to `main` deploys only the Firebase targets that changed (functions, rules, indexes), gated on the same tests.

Features are built spec first: each change starts from a written spec and tests, and goes through a pull request with automated review before it merges.

## Running locally

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md). You need your own Firebase project and keys in a `.env` file (template in `.env.template`).

## License

Copyright © 2025-2026 Luciano Santillan. All rights reserved. The code is public for viewing and evaluation only; see [LICENSE](LICENSE).
