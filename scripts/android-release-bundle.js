#!/usr/bin/env node

const { execSync } = require('child_process');
const { runGradle, mobileRoot } = require('./lib/run-gradle');

execSync('node scripts/bump-android-version-code.js', { cwd: mobileRoot, stdio: 'inherit' });

runGradle('bundleRelease', { NODE_ENV: 'production', APP_VARIANT: 'release', EXPO_NO_METRO_WORKSPACE_ROOT: '1' });
