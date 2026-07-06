import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sentry from '@sentry/react-native';
import { log } from './error-logging';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
  FIREBASE_FIRESTORE_DATABASE,
  GOOGLE_WEB_CLIENT_ID,
} from '@env';

const REQUIRED_ENV_KEYS = [
  'FIREBASE_API_KEY',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_APP_ID',
  'GOOGLE_WEB_CLIENT_ID',
] as const;

/** Firestore database id the app uses (`(default)` when env is unset). */
export function getActiveFirestoreDatabaseId(): string {
  const id = (FIREBASE_FIRESTORE_DATABASE ?? '').trim();
  return id.length > 0 ? id : '(default)';
}

function getEnvCheck(): { ok: true } | { ok: false; missing: string[] } {
  const env: Record<string, string | undefined> = {
    FIREBASE_API_KEY,
    FIREBASE_AUTH_DOMAIN,
    FIREBASE_PROJECT_ID,
    FIREBASE_STORAGE_BUCKET,
    FIREBASE_MESSAGING_SENDER_ID,
    FIREBASE_APP_ID,
    GOOGLE_WEB_CLIENT_ID,
  };
  const missing = REQUIRED_ENV_KEYS.filter((k) => !env[k] || String(env[k]).trim() === '');
  if (missing.length > 0) return { ok: false, missing: [...missing] };
  return { ok: true };
}

function initFirebase() {
  const envCheck = getEnvCheck();
  if (!envCheck.ok) {
    const msg = `[Firebase] Missing or empty env in release build: ${envCheck.missing.join(', ')}. ` +
      'For EAS: add these as EAS Secrets or env in eas.json and ensure .env is present at build time.';
    console.error(msg);
    Sentry.captureMessage(msg, { level: 'error' });
    throw new Error(msg);
  }

  const firebaseConfig = {
    apiKey: FIREBASE_API_KEY,
    authDomain: FIREBASE_AUTH_DOMAIN,
    projectId: FIREBASE_PROJECT_ID,
    storageBucket: FIREBASE_STORAGE_BUCKET,
    messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
    appId: FIREBASE_APP_ID,
  };

  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  const authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });

  const firestoreDbId = (FIREBASE_FIRESTORE_DATABASE ?? '').trim();
  const dbInstance =
    firestoreDbId.length > 0 ? getFirestore(app, firestoreDbId) : getFirestore(app);
  if (__DEV__) {
    console.log('[Firebase] Firestore database:', getActiveFirestoreDatabaseId());
  }

  const storageInstance = getStorage(app);
  const functionsInstance = getFunctions(app);

  try {
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID,
      offlineAccess: true,
    });
  } catch (e) {
    log.error(e, '[Firebase] GoogleSignin.configure failed');
    throw e;
  }

  return { app, authInstance, dbInstance, storageInstance, functionsInstance };
}

let app: ReturnType<typeof getApps>[0];
let auth: ReturnType<typeof initializeAuth>;
let db: ReturnType<typeof getFirestore>;
let storage: ReturnType<typeof getStorage>;
let functions: ReturnType<typeof getFunctions>;

try {
  const inited = initFirebase();
  app = inited.app;
  auth = inited.authInstance;
  db = inited.dbInstance;
  storage = inited.storageInstance;
  functions = inited.functionsInstance;
} catch (e) {
  log.error(e, '[Firebase] Init failed. Check that .env (or EAS env) has FIREBASE_* and GOOGLE_WEB_CLIENT_ID.');
  throw e;
}

export { auth, db, storage, functions };
export default app;
