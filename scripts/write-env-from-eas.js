#!/usr/bin/env node
/**
 * On EAS Build, .env is not in the repo. This script writes apps/mobile/.env
 * from EAS env vars (Secrets or eas.json env) so react-native-dotenv can inline them.
 * Run from apps/mobile via: node scripts/write-env-from-eas.js
 * EAS sets EAS_BUILD=true; when unset, we no-op so local dev keeps using your real .env.
 */
const fs = require('fs');
const path = require('path');

if (!process.env.EAS_BUILD) {
  console.log('[write-env-from-eas] EAS_BUILD not set, skipping (use your local .env).');
  process.exit(0);
}

const envPath = path.join(__dirname, '..', '.env');
const keys = [
  'SENTRY_DSN',
  'FIREBASE_API_KEY',
  'FIREBASE_AUTH_DOMAIN',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_STORAGE_BUCKET',
  'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_APP_ID',
  'FIREBASE_FIRESTORE_DATABASE',
  'GOOGLE_WEB_CLIENT_ID',
  'REVENUECAT_API_KEY_ANDROID',
  'ANDROID_PREMIUM_SUBSCRIPTION_ID',
];

const lines = [];
for (const key of keys) {
  const value = process.env[key];
  if (value != null && String(value).trim() !== '') {
    lines.push(`${key}=${value}`);
  }
}

if (lines.length === 0) {
  console.warn('[write-env-from-eas] No env vars found. Add FIREBASE_* and GOOGLE_WEB_CLIENT_ID (and optionally SENTRY_DSN) as EAS Secrets.');
  process.exit(1);
}

fs.writeFileSync(envPath, lines.join('\n') + '\n', 'utf8');
console.log('[write-env-from-eas] Wrote .env with', lines.length, 'variables.');
