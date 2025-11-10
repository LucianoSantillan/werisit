import * as Sentry from '@sentry/react-native';
import { SENTRY_DSN } from '@env';

// To get your DSN:
// 1. Go to https://sentry.io
// 2. Create a free account
// 3. Create a new React Native project
// 4. Copy the DSN from the project settings
// 5. Add it to your .env file as SENTRY_DSN

Sentry.init({
  dsn: SENTRY_DSN || 'https://placeholder@placeholder.ingest.sentry.io/placeholder',
  // Set tracesSampleRate to 1.0 to capture 100% of transactions for performance monitoring.
  // We recommend adjusting this value in production
  tracesSampleRate: 1.0,
  // Enable in development for testing
  enabled: true,
  environment: __DEV__ ? 'development' : 'production',
  // Enable debugging output to help troubleshoot
  debug: __DEV__,
});
