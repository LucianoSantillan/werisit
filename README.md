# Mobile App

React Native mobile application built with Expo.

## Prerequisites

- Node.js
- Android SDK
- Android Emulator

## E2E Testing

This project uses [Maestro](https://maestro.mobile.dev/) for end-to-end testing.

### Running E2E Tests

```bash
npm run test:e2e
```

Or with explicit Android SDK path:

```bash
npm run test:e2e:android
```

### Android Emulator Setup for E2E Tests

Before running E2E tests on Android, you need to disable the stylus handwriting feature to prevent interference with the tests:

```bash
adb shell settings put secure stylus_handwriting_enabled 0
```

This prevents the "Try out your stylus" popup from appearing during text input, which can cause tests to fail.

## Troubleshooting

### Missing Firebase / env vars at runtime

```
ERROR  [Error: [Firebase] Missing or empty env in release build: FIREBASE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_APP_ID, GOOGLE_WEB_CLIENT_ID. For EAS: add these as EAS Secrets or env in eas.json and ensure .env is present at build time.]
```

This error means `@env` values were not inlined when Metro bundled the app. It can happen on local debug builds (`npm run android:debug:device`) — the message mentions EAS and "release build", but that guidance also applies when env vars are missing locally.

**Check first:**

1. `apps/mobile/.env` exists (it is gitignored — copy `.env.template` to `.env` and fill in the values, or copy from a teammate).
2. The file is named `.env`, not `.env.txt` (common on Windows).
3. Required keys are set: `FIREBASE_*`, `GOOGLE_WEB_CLIENT_ID`, etc.

**If `.env` is correct, clear Metro cache and rebuild:**

```bash
cd apps/mobile
npx expo start -c
```

In another terminal:

```bash
npm run android:debug:device
```

For EAS production builds, add the same variables as [EAS Secrets](https://docs.expo.dev/build-reference/variables/) or in `eas.json` — see `scripts/write-env-from-eas.js`.

### Local Firebase emulators

Debug builds can opt into the Firebase Local Emulator Suite (Firestore +
Storage) instead of production `(default)`, so local/test data never lands in
real user data. This is off by default — without it, a debug build behaves
exactly as before.

Start the emulators:

```bash
npm run emulators:start          # persistent: imports/exports .firebase-emulator-data/ (gitignored)
npm run emulators:start:fresh    # empty dataset; does not touch persisted data
```

The command prints host-mapping guidance on startup. Then set in `.env`:

- `USE_FIREBASE_EMULATOR=true` — connects debug builds to the emulator suite instead of production.
- `FIREBASE_EMULATOR_HOST` — optional. Defaults to `10.0.2.2` (Android emulator's loopback to the host machine). Set it to your machine's LAN IP when testing on a physical device.

`@env` values are inlined at Metro transform time, so after changing `.env` you must clear the cache and reload:

```bash
npx expo start -c
```

A `__DEV__`-only banner appears in the running app whenever it is connected
to production, or when it is configured for the emulator but a ~3s startup
probe finds it unreachable — this catches the otherwise-silent case where the
Firestore SDK just goes offline instead of erroring. No banner means you're
either on a release build or correctly connected to the emulator.

Cloud Functions (`requireEntitled`, `checkAndIncrementQuota`,
`revenueCatWebhook`, ...) are **not** emulated and always run against real
production `(default)`, regardless of which Firestore/Storage backend the
client uses — keep that in mind when testing entitlement/subscription flows.

**Env reference**: `types/env.d.ts` is the source of truth for every `@env`
key this app reads, including `USE_FIREBASE_EMULATOR`/
`FIREBASE_EMULATOR_HOST` (see the doc comments there for defaults). Copy
`.env.template` to `.env` and fill in the values; both emulator variables
default to blank/unset, which is the same as not using the emulator at all.
