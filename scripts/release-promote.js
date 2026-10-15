#!/usr/bin/env node

// Promotes the build currently on the alpha (closed testing) track to production at 100%.
// Run it manually after testing the alpha build uploaded by `npm run release:play`.
const fs = require('fs');
const { spawnGradle, getGradlePath, mobileRoot } = require('./lib/run-gradle');
const { buildPromoteArgs, checkPromoteFiles } = require('./lib/release-play');

async function main() {
  const dryRun = process.argv.slice(2).includes('--dry-run');
  const unknown = process.argv.slice(2).filter((arg) => arg !== '--dry-run');
  if (unknown.length > 0) {
    console.error(`\n❌ Unknown argument: ${unknown[0]} (supported: --dry-run)`);
    process.exit(2);
  }

  const gradlePath = getGradlePath();
  const errors = checkPromoteFiles(fs.existsSync, mobileRoot, gradlePath);
  if (errors.length > 0) {
    console.error(`\n❌ Cannot promote:\n${errors.map((e) => `   - ${e}`).join('\n')}`);
    process.exit(1);
  }

  const args = buildPromoteArgs();
  console.log(`\nℹ️  Promoting alpha -> production (100% rollout):\n   (cd android && ./gradlew ${args.join(' ')})`);
  if (dryRun) {
    console.log('\nℹ️  Dry run: nothing was promoted.');
    return;
  }

  const status = await spawnGradle(args, {}, { checkFresh: false });
  if (status !== 0) {
    console.error('\n❌ Promotion failed. Nothing was promoted.');
    process.exit(status);
  }
  console.log('\n✅ Promoted the alpha build to production.');
}

main().catch((err) => {
  console.error(`\n❌ ${err.message}`);
  process.exit(1);
});
