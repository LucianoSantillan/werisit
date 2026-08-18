#!/usr/bin/env node

const { runGradle } = require('./lib/run-gradle');

// versionCode is baked into android/app/build.gradle only by `expo prebuild` — bumping
// app.config.js here would never reach the built AAB. Callers that need a version bump
// must run it before prebuild (see android-release-prebuild-bundle.js).
runGradle('bundleRelease', { NODE_ENV: 'production', APP_VARIANT: 'release', EXPO_NO_METRO_WORKSPACE_ROOT: '1' });
