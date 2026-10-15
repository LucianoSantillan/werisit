#!/usr/bin/env node

// Builds the release AAB and uploads it to the Play closed testing track (alpha).
// Promoting alpha -> production is a separate, manual step: npm run release:promote.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { spawnGradle, mobileRoot } = require('./lib/run-gradle');
const {
  parseArgs,
  readVersionInfo,
  buildReleaseTag,
  buildPushCommands,
  buildPlan,
  runPreflight,
} = require('./lib/release-play');

const RELEASE_ENV = { NODE_ENV: 'production', APP_VARIANT: 'release', EXPO_NO_METRO_WORKSPACE_ROOT: '1' };

function exec(cmd, args) {
  const result = spawnSync(cmd, args, { cwd: mobileRoot, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error((result.stderr || result.error?.message || `${cmd} exited with ${result.status}`).trim());
  }
  return result.stdout.trim();
}

function run(cmd, args, env = {}) {
  const result = spawnSync(cmd, args, {
    cwd: mobileRoot,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  return result.status === null ? 1 : result.status;
}

// No shell: with `shell: true` on Windows, Node joins args with spaces unquoted, so a
// commit/tag message would be re-split into separate arguments. Only npm/gradle need the shell.
function git(args) {
  const result = spawnSync('git', args, { cwd: mobileRoot, stdio: 'inherit' });
  return result.status === null ? 1 : result.status;
}

function fail(message, status = 1) {
  console.error(`\n❌ ${message}`);
  process.exit(status);
}

function failAfterBump(message, versionCode) {
  fail(
    `${message}\n   app.config.js still holds the bumped versionCode (${versionCode}) and is NOT committed.\n` +
      '   Run `git checkout app.config.js` to discard the bump, fix the problem and rerun.'
  );
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    fail(err.message, 2);
  }

  const configPath = path.join(mobileRoot, 'app.config.js');
  const { version, versionCode } = readVersionInfo(fs.readFileSync(configPath, 'utf8'));
  const nextCode = versionCode + 1;
  const tag = buildReleaseTag(version, nextCode);

  console.log('\nℹ️  Running preflight checks...');
  const preflight = runPreflight({ exec, exists: fs.existsSync, root: mobileRoot });
  if (!preflight.ok) fail(`Preflight failed:\n${preflight.errors.map((e) => `   - ${e}`).join('\n')}`);
  console.log('✅ Preflight passed.');

  console.log(`\nPlanned steps:\n${buildPlan({ version, versionCode, push: options.push }).map((s, i) => `  ${i + 1}. ${s}`).join('\n')}`);
  if (options.dryRun) {
    console.log('\nℹ️  Dry run: nothing was bumped, built, uploaded, committed or tagged.');
    return;
  }

  for (const script of ['lint', 'check-for-typescript-errors', 'test']) {
    console.log(`\n▶ npm run ${script}`);
    if (run('npm', ['run', script]) !== 0) fail(`npm run ${script} failed. Nothing was changed.`);
  }

  if (run('node', ['scripts/bump-android-version-code.js']) !== 0) fail('Could not bump versionCode.');
  // versionCode is baked into android/app/build.gradle only by `expo prebuild`, so bump first.
  if (run('node', ['scripts/android-release-prebuild.js']) !== 0) failAfterBump('Prebuild failed.', nextCode);

  console.log('\n▶ gradlew publishReleaseBundle (build + upload to alpha)');
  if ((await spawnGradle('publishReleaseBundle', RELEASE_ENV)) !== 0) {
    failAfterBump('Upload to Play failed.', nextCode);
  }

  const message = `chore(android): bump versionCode to ${nextCode}`;
  if (git(['add', 'app.config.js']) !== 0 || git(['commit', '-m', message]) !== 0) {
    fail(`The AAB WAS uploaded, but committing the bump failed. Commit app.config.js manually: ${message}`);
  }
  if (git(['tag', '-a', tag, '-m', `Android release ${tag}`]) !== 0) {
    fail(`The AAB WAS uploaded and the bump committed, but tagging failed. Create the tag manually: ${tag}`);
  }

  const pushCommands = buildPushCommands(tag);
  if (options.push) {
    for (const command of pushCommands) {
      if (git(command.split(' ').slice(1)) !== 0) fail(`"${command}" failed. Run the push commands manually:\n   ${pushCommands.join('\n   ')}`);
    }
  } else {
    console.log(`\nℹ️  Not pushed. To publish the bump commit and tag:\n   ${pushCommands.join('\n   ')}`);
  }

  console.log(`\n✅ Uploaded versionCode ${nextCode} to the alpha track (${tag}).`);
  console.log('   After testing it, promote to production with: npm run release:promote');
}

main().catch((err) => fail(err.message));
