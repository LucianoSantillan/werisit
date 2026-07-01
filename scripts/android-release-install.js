#!/usr/bin/env node

const path = require('path');
const { spawnSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

const apk = path.join(mobileRoot, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');

const result = spawnSync('adb', ['install', '-r', apk], {
  stdio: 'inherit',
  shell: true,
});

process.exit(result.status === null ? 1 : result.status);
