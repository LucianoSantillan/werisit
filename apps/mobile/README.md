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
