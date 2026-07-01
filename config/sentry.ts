import * as Sentry from '@sentry/react-native';
import { SENTRY_DSN } from '@env';

// To get your DSN:
// 1. Go to https://sentry.io
// 2. Create a new React Native project
// 3. Copy the DSN from Project Settings → Client Keys
// 4. Add SENTRY_DSN=... to apps/mobile/.env and rebuild

const PLACEHOLDER_DSN = 'https://placeholder@placeholder.ingest.sentry.io/placeholder';

function isValidDsn(dsn: string | undefined): boolean {
  if (!dsn || typeof dsn !== 'string') return false;
  const trimmed = dsn.trim();
  if (!trimmed || trimmed === PLACEHOLDER_DSN) return false;
  return trimmed.startsWith('https://') && trimmed.includes('@') && trimmed.includes('sentry.io');
}

const dsn = (SENTRY_DSN ?? '').trim() || PLACEHOLDER_DSN;
const valid = isValidDsn(dsn);

// Always log so you can see this in Metro terminal (dev) or: adb logcat | grep -i sentry (release)
const dsnDefined = typeof SENTRY_DSN === 'string' && SENTRY_DSN.trim().length > 0;
console.warn(
  `[Sentry] config loaded. DSN defined: ${dsnDefined}, DSN valid: ${valid}, __DEV__: ${__DEV__}. ` +
    (valid ? 'Initializing.' : 'Not initializing – check .env and rebuild.')
);

// Sentry runs in both development and release. __DEV__ only sets the environment tag and debug logging.
if (valid) {
  Sentry.init({
    dsn,
    tracesSampleRate: 1.0,
    enabled: true,
    environment: __DEV__ ? 'development' : 'production',
    debug: __DEV__, // Verbose transport logs only in dev; release still sends all events
  });
  Sentry.captureMessage('Sentry initialized', { level: 'info' });
  Sentry.flush().catch(() => {});
  if (__DEV__) {
    console.log('[Sentry] Initialized. Events in Sentry → Discover (filter by level:info or message).');
  }
} else {
  const raw = typeof SENTRY_DSN === 'string' ? SENTRY_DSN.trim() : String(SENTRY_DSN);
  console.warn(
    '[Sentry] Not initializing: invalid or missing SENTRY_DSN in .env. ' +
      `Got: ${raw ? `${raw.slice(0, 30)}...` : '(empty)'}. ` +
      'Add your DSN from sentry.io → Project Settings → Client Keys. Rebuild after changing .env.'
  );
}
