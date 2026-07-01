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

1. `apps/mobile/.env` exists (it is gitignored — copy from a teammate or create it locally).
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
