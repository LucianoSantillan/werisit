const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { createFingerprintAsync, diffFingerprints } = require('@expo/fingerprint');

function fingerprintPath(mobileRoot) {
  return path.join(mobileRoot, 'android', '.prebuild-fingerprint.json');
}

// SENTRY_DSN is read straight from .env by plugins/withSentryNativeAutoInit.js and baked
// into AndroidManifest.xml at prebuild time — @expo/fingerprint has no visibility into
// .env, so it's added explicitly below. Only this one value: the rest of .env (RevenueCat
// keys, etc.) is inlined at the Gradle JS-bundle-embed step, not prebuild, and shouldn't
// force a re-prebuild.
function readSentryDsn(mobileRoot) {
  const envPath = path.join(mobileRoot, '.env');
  if (!fs.existsSync(envPath)) return '';
  return dotenv.parse(fs.readFileSync(envPath)).SENTRY_DSN || '';
}

// Fingerprints only android inputs (app.config.js, plugins/*.js, native deps via
// autolinking, google-services.json, assets, ...) — not android/'s own generated
// files — so it stays stable across debug/release builds on the same prebuilt tree
// and only changes when something that would actually change prebuild's output does.
function fingerprintOptions(mobileRoot) {
  return {
    platforms: ['android'],
    silent: true,
    extraSources: [
      {
        type: 'contents',
        id: 'sentryDsn',
        contents: readSentryDsn(mobileRoot),
        reasons: ['SENTRY_DSN (.env) baked into AndroidManifest.xml by withSentryNativeAutoInit'],
      },
    ],
  };
}

function computeFingerprint(mobileRoot) {
  return createFingerprintAsync(mobileRoot, fingerprintOptions(mobileRoot));
}

async function saveFingerprint(mobileRoot) {
  const fingerprint = await computeFingerprint(mobileRoot);
  fs.writeFileSync(fingerprintPath(mobileRoot), JSON.stringify(fingerprint, null, 2));
}

function readStoredFingerprint(mobileRoot) {
  const storedPath = fingerprintPath(mobileRoot);
  if (!fs.existsSync(path.join(mobileRoot, 'android')) || !fs.existsSync(storedPath)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(storedPath, 'utf8'));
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

// Human-readable reason for a non-fresh status — shared by every caller so the "why" is
// worded identically whether it's blocking a build or explaining why prebuild is running.
function describeStaleness(status) {
  if (status.reason === 'missing') {
    return 'android/ has no recorded prebuild fingerprint yet (first run, or android/ was deleted).';
  }
  return `android/ is stale — these changed since the last prebuild:\n${describeDiff(status.diff)}`;
}

const FRESH_LABEL = 'app.config.js, plugins, native deps, and SENTRY_DSN (.env)';

// { fresh: true } or { fresh: false, reason: 'missing' | 'stale', diff? }
async function checkFreshness(mobileRoot) {
  const stored = readStoredFingerprint(mobileRoot);
  if (!stored) {
    return { fresh: false, reason: 'missing' };
  }

  const current = await computeFingerprint(mobileRoot);
  if (current.hash === stored.hash) {
    return { fresh: true };
  }

  return { fresh: false, reason: 'stale', diff: diffFingerprints(stored, current) };
}

// Aborts (process.exit(1)) if android/ is missing or stale relative to app.config.js,
// plugins/, native deps, and SENTRY_DSN. Logs and returns when it's safe to build without
// prebuild — always logging (not just on abort) so a later failure downstream leaves
// evidence in the log that this check ran and passed. Used before assembleDebug/
// assembleRelease/bundleRelease.
async function assertAndroidTreeFresh(mobileRoot) {
  const status = await checkFreshness(mobileRoot);
  if (status.fresh) {
    console.log(`✅ Prebuild freshness check passed — android/ is in sync with ${FRESH_LABEL}.`);
    return;
  }

  const hint =
    'Run npm run android:debug:prebuild-build-install (debug) or ' +
    'android:release:prebuild-build-install / prebuild-bundle (release) first.';
  console.error(`\n❌ ${describeStaleness(status)}\n\n${hint}\n`);
  process.exit(1);
}

module.exports = { assertAndroidTreeFresh, saveFingerprint, checkFreshness, describeStaleness, FRESH_LABEL };
