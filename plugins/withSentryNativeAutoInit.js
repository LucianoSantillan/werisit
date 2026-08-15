const path = require('path');
const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PLACEHOLDER_DSN = 'https://placeholder@placeholder.ingest.sentry.io/placeholder';

function isValidDsn(dsn) {
  if (!dsn || typeof dsn !== 'string') return false;
  const trimmed = dsn.trim();
  if (!trimmed || trimmed === PLACEHOLDER_DSN) return false;
  return trimmed.startsWith('https://') && trimmed.includes('@') && trimmed.includes('sentry.io');
}

// The Sentry Android SDK only installs its native (NDK + uncaught-exception) crash
// handler once the JS bridge calls Sentry.init() — so a crash before the JS engine
// starts (native library load, JNI init) is otherwise never reported. Setting
// io.sentry.auto-init=true makes the native SDK initialize itself during
// Application.onCreate, before any JS runs, closing that gap.
function withSentryNativeAutoInit(config) {
  const dsn = process.env.SENTRY_DSN;

  if (!isValidDsn(dsn)) {
    throw new Error(
      '[withSentryNativeAutoInit] SENTRY_DSN is missing or invalid in .env — refusing to prebuild. ' +
        'Set a real DSN from sentry.io before building, or native crash capture will silently be disabled.'
    );
  }

  return withAndroidManifest(config, (config) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);

    AndroidConfig.Manifest.addMetaDataItemToMainApplication(mainApplication, 'io.sentry.auto-init', 'true');
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(mainApplication, 'io.sentry.dsn', dsn.trim());

    return config;
  });
}

module.exports = withSentryNativeAutoInit;
