#!/usr/bin/env node

const path = require('path');
const { spawnSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

const apk = path.join(
  mobileRoot,
  'android/app/build/outputs/apk/debug/app-debug.apk'
);

const result = spawnSync('adb', ['install', '-r', apk], {
  cwd: mobileRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

process.exit(result.status === null ? 1 : result.status);
