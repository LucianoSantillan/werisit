const fs = require('fs');
const path = require('path');
const { createFingerprintAsync, diffFingerprints } = require('@expo/fingerprint');

// Fingerprints only android inputs (app.config.js, plugins/*.js, native deps via
// autolinking, google-services.json, assets, ...) — not android/'s own generated
// files — so it stays stable across debug/release builds on the same prebuilt tree
// and only changes when something that would actually change prebuild's output does.
const FINGERPRINT_OPTIONS = { platforms: ['android'], silent: true };

function fingerprintPath(mobileRoot) {
  return path.join(mobileRoot, 'android', '.prebuild-fingerprint.json');
}

async function saveFingerprint(mobileRoot) {
  const fingerprint = await createFingerprintAsync(mobileRoot, FINGERPRINT_OPTIONS);
  fs.writeFileSync(fingerprintPath(mobileRoot), JSON.stringify(fingerprint, null, 2));
}

function describeDiff(diff) {
  return diff
    .map((item) => {
      if (item.op === 'added') return `  + ${item.addedSource.filePath || item.addedSource.id}`;
      if (item.op === 'removed') return `  - ${item.removedSource.filePath || item.removedSource.id}`;
      return `  ~ ${item.afterSource.filePath || item.afterSource.id}`;
    })
    .join('\n');
}

// Aborts (process.exit(1)) if android/ is missing or stale relative to app.config.js,
// plugins/, and native deps. Resolves silently when it's safe to build without prebuild.
async function assertAndroidTreeFresh(mobileRoot) {
  const hint =
    'Run npm run android:debug:prebuild-build-install (debug) or ' +
    'android:release:prebuild-build-install / prebuild-bundle (release) first.';

  const storedPath = fingerprintPath(mobileRoot);
  if (!fs.existsSync(path.join(mobileRoot, 'android')) || !fs.existsSync(storedPath)) {
    console.error(`\n❌ android/ has no recorded prebuild fingerprint yet.\n${hint}\n`);
    process.exit(1);
  }

  const stored = JSON.parse(fs.readFileSync(storedPath, 'utf8'));
  const current = await createFingerprintAsync(mobileRoot, FINGERPRINT_OPTIONS);

  if (current.hash === stored.hash) {
    return;
  }

  const diff = diffFingerprints(stored, current);
  console.error(
    `\n❌ android/ is stale — these changed since the last prebuild:\n${describeDiff(diff)}\n\n${hint}\n`
  );
  process.exit(1);
}

module.exports = { assertAndroidTreeFresh, saveFingerprint };
