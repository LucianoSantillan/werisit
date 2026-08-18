#!/usr/bin/env node

const { spawnSync } = require('child_process');
const { mobileRoot } = require('./lib/run-gradle');
const { saveFingerprint, checkFreshness, describeStaleness, FRESH_LABEL } = require('./lib/check-prebuild-freshness');

async function main() {
  const status = await checkFreshness(mobileRoot);
  if (status.fresh) {
    console.log(`\n✅ Prebuild skipped — android/ is already in sync with ${FRESH_LABEL}.\n`);
    process.exit(0);
  }

  console.log(`\n⚠️  Prebuild needed — ${describeStaleness(status)}\n   Running expo prebuild --clean...\n`);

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
