#!/usr/bin/env node

const { spawnSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');
const { saveFingerprint, isAndroidTreeFresh } = require('./lib/check-prebuild-freshness');

async function main() {
  if (await isAndroidTreeFresh(mobileRoot)) {
    console.log(
      '\n✅ android/ is already in sync with app.config.js, plugins, native deps, and SENTRY_DSN — skipping prebuild.\n'
    );
    process.exit(0);
  }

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

  if (result.status !== 0) {
    process.exit(result.status === null ? 1 : result.status);
  }

  await saveFingerprint(mobileRoot);
  process.exit(0);
}

main();
