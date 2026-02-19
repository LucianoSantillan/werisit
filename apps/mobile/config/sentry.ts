import * as Sentry from '@sentry/react-native';
import { SENTRY_DSN } from '@env';

// To get your DSN:
// 1. Go to https://sentry.io
// 2. Create a free account
// 3. Create a new React Native project
// 4. Copy the DSN from the project settings
// 5. Add it to your .env file as SENTRY_DSN

const PLACEHOLDER_DSN = 'https://placeholder@placeholder.ingest.sentry.io/placeholder';

function isValidDsn(dsn: string | undefined): boolean {
  if (!dsn || typeof dsn !== 'string') return false;
  const trimmed = dsn.trim();
  if (!trimmed || trimmed === PLACEHOLDER_DSN) return false;
  return trimmed.startsWith('https://') && trimmed.includes('@') && trimmed.includes('sentry.io');
}

const dsn = (SENTRY_DSN ?? '').trim() || PLACEHOLDER_DSN;

if (isValidDsn(dsn)) {
  Sentry.init({
    dsn,
    tracesSampleRate: 1.0,
    enabled: true,
    environment: __DEV__ ? 'development' : 'production',
    // Set to true to see Sentry transport logs in Metro/device console (confirm events are sent)
    debug: true,
  });
} else {
  if (__DEV__) {
    console.warn(
      '[Sentry] Not initializing: invalid or missing SENTRY_DSN in .env. ' +
        'Add your DSN from sentry.io → Project Settings → Client Keys. ' +
        'For release builds, rebuild after changing .env.'
    );
  }
}
