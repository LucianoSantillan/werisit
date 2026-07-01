#!/usr/bin/env node

const { spawnSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');

const result = spawnSync(
  'npx',
  ['expo', 'prebuild', '--clean'],
  {
    cwd: mobileRoot,
    env: { ...process.env, APP_VARIANT: 'debug' },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }
);

process.exit(result.status === null ? 1 : result.status);
