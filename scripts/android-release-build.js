#!/usr/bin/env node

const { runGradle } = require('./lib/run-gradle');

runGradle('assembleRelease', { NODE_ENV: 'production', APP_VARIANT: 'release', EXPO_NO_METRO_WORKSPACE_ROOT: '1' });
