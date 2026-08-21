import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sentry from '@sentry/react-native';
import { log } from './error-logging';
import { resolveFirebaseBackend, describeFirebaseBackend, type FirebaseBackend } from './firebase-backend';
import {
  FIREBASE_API_KEY,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_APP_ID,
  GOOGLE_WEB_CLIENT_ID,
  USE_FIREBASE_EMULATOR,
  FIREBASE_EMULATOR_HOST,
} from '@env';

const REQUIRED_ENV_KEYS = [
  'FIREBASE_API_KEY',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_APP_ID',
  'GOOGLE_WEB_CLIENT_ID',
] as const;

let activeBackend: FirebaseBackend | undefined;

/** Which Firestore/Storage backend this build is actually connected to. */
export function getActiveFirestoreBackend(): FirebaseBackend {
  if (!activeBackend) {
    throw new Error('[Firebase] getActiveFirestoreBackend() called before initFirebase() completed.');
  }
  return activeBackend;
}

/** `'cloud:(default)'` | `'emulator:10.0.2.2:8089'` — for Sentry extras and logs. */
export function getActiveFirestoreBackendLabel(): string {
  return describeFirebaseBackend(getActiveFirestoreBackend());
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

  const backend = resolveFirebaseBackend({
    isDev: __DEV__,
    useEmulatorFlag: USE_FIREBASE_EMULATOR,
    hostOverride: FIREBASE_EMULATOR_HOST,
  });

  const dbInstance = getFirestore(app);
  const storageInstance = getStorage(app);
  // connectFirestoreEmulator/connectStorageEmulator must run before any
  // other Firestore/Storage call or connectFirestoreEmulator throws
  // FAILED_PRECONDITION (a re-configuration guard). Calling it here, right
  // after getFirestore/getStorage and before `db`/`storage` are exported,
  // guarantees this is the first touch of both instances. An unreachable
  // emulator does NOT throw here — the client just goes offline silently
  // (see the DevBackendBanner reachability probe for the visible warning).
  // Once pinned to a target, the SDK never falls back to the other one.
  if (backend.kind === 'emulator') {
    connectFirestoreEmulator(dbInstance, backend.host, backend.firestorePort);
    // `storage.rules` is intentionally unchanged for the emulator (see
    // "Production path integrity" in the spec). The overly-restrictive
    // image-upload rule that once blocked storage writes was already fixed
    // against production in bf2deeb, so the emulator evaluates the same
    // already-fixed rules and image uploads are expected to succeed here too.
    connectStorageEmulator(storageInstance, backend.host, backend.storagePort);
  }
  activeBackend = backend;
  if (__DEV__) {
    console.log('[Firebase] backend:', describeFirebaseBackend(backend));
  }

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
