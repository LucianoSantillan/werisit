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
    // Declare xmlns:tools if it isn't already (needed for tools:replace below).
    config.modResults.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';

    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);

    AndroidConfig.Manifest.addMetaDataItemToMainApplication(mainApplication, 'io.sentry.auto-init', 'true');
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(mainApplication, 'io.sentry.dsn', dsn.trim());

    // @sentry/react-native's own manifest ships io.sentry.auto-init=false, so the
    // manifest merger needs to be told our value wins.
    const autoInitItem = mainApplication['meta-data'].find(
      (item) => item.$['android:name'] === 'io.sentry.auto-init'
    );
    autoInitItem.$['tools:replace'] = 'android:value';

    return config;
  });
}

module.exports = withSentryNativeAutoInit;
