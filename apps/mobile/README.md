# Mobile App

React Native mobile application built with Expo.

## Prerequisites

- Node.js
- Android SDK
- Android Emulator

## Setup

### Android SDK Configuration

Set the `ANDROID_HOME` environment variable. Add this to your `~/.zshrc` (or `~/.bashrc` for bash):

```bash
# Android SDK
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

Then reload your shell configuration:

```bash
source ~/.zshrc
```

## Installation

```bash
npm install
```

## Running the App

### Android

```bash
npm run android
```

Or with inline environment variable:

```bash
cd apps/mobile
ANDROID_HOME=$HOME/Android/Sdk npm run android
```

### iOS

```bash
npm run ios
```

### Web

```bash
npm run web
```

## Development

Start the Metro bundler:

```bash
npm start
```

If port 8081 is in use, you can specify a different port:

```bash
PORT=8082 npm start
```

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
