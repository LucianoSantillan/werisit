/**
 * Pure resolver for which Firebase backend (production cloud vs. local
 * emulator suite) a debug build should connect to. Deliberately has NO
 * `@env` or `firebase` imports so it stays unit-testable without booting
 * the real Firebase SDK or requiring a `.env` file — see `firebase.ts`,
 * which wires this resolver's output to `connectFirestoreEmulator`/
 * `connectStorageEmulator`.
 */

/** Android emulator's host-loopback address (reaches the host machine). */
export const EMULATOR_DEFAULT_HOST = '10.0.2.2';
/** Must match `firebase.json`'s `emulators.firestore.port`. */
export const EMULATOR_FIRESTORE_PORT = 8089;
/** Must match `firebase.json`'s `emulators.storage.port`. */
export const EMULATOR_STORAGE_PORT = 9199;

const HOST_PATTERN = /^[A-Za-z0-9][A-Za-z0-9.-]*$/;

export type FirebaseBackend =
  | { kind: 'cloud'; databaseId: '(default)' }
  | { kind: 'emulator'; host: string; firestorePort: number; storagePort: number };

export interface ResolveFirebaseBackendInput {
  isDev: boolean;
  useEmulatorFlag: string | undefined;
  hostOverride: string | undefined;
}

/**
 * Resolves which backend a debug build should connect to.
 *
 * Rules, in order:
 * 1. `isDev !== true` -> `cloud`. Release builds can never reach the
 *    emulator branch, regardless of env.
 * 2. `useEmulatorFlag` case/whitespace-insensitively must equal `'true'`,
 *    otherwise -> `cloud`.
 * 3. `hostOverride === undefined` (not provided at all) -> `EMULATOR_DEFAULT_HOST`.
 *    Otherwise the override is trimmed and used as-is, even if that trims
 *    down to an empty string.
 * 4. The resolved host must be a bare hostname/IP (no scheme, port, or
 *    path, non-empty) or this throws — this is what rejects a
 *    whitespace-only or empty-but-provided override instead of silently
 *    falling back to the default.
 *
 * Throws on a malformed host override. Never throws otherwise.
 */
export function resolveFirebaseBackend(input: ResolveFirebaseBackendInput): FirebaseBackend {
  if (input.isDev !== true) {
    return { kind: 'cloud', databaseId: '(default)' };
  }

  if (input.useEmulatorFlag?.trim().toLowerCase() !== 'true') {
    return { kind: 'cloud', databaseId: '(default)' };
  }

  // Distinguish "not provided" (undefined -> silently use the default host)
  // from "explicitly provided but blank/malformed" (-> throw). Trimming a
  // provided-but-whitespace-only override collapses to '', which still
  // fails HOST_PATTERN below and throws, rather than silently falling back.
  const host = input.hostOverride === undefined ? EMULATOR_DEFAULT_HOST : input.hostOverride.trim();
  if (!HOST_PATTERN.test(host)) {
    throw new Error(
      `[Firebase] FIREBASE_EMULATOR_HOST must be a bare hostname or IP (no scheme, port, or path). Got: "${input.hostOverride}"`
    );
  }

  return {
    kind: 'emulator',
    host,
    firestorePort: EMULATOR_FIRESTORE_PORT,
    storagePort: EMULATOR_STORAGE_PORT,
  };
}

/** `'cloud:(default)'` | `'emulator:10.0.2.2:8089'` — for Sentry extras and logs. */
export function describeFirebaseBackend(backend: FirebaseBackend): string {
  if (backend.kind === 'cloud') {
    return `cloud:${backend.databaseId}`;
  }
  return `emulator:${backend.host}:${backend.firestorePort}`;
}
