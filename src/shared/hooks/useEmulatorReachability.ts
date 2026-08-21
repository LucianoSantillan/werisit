import { useEffect, useState } from 'react';
import type { FirebaseBackend } from '../lib/firebase-backend';

/** ~3s timeout for the one-shot startup reachability probe. */
export const EMULATOR_PROBE_TIMEOUT_MS = 3000;

/**
 * One-shot ~3s reachability probe against the emulator root. Returns `null`
 * while probing (or when connected to cloud — no probe needed), then
 * `true`/`false` once it settles.
 *
 * This is the mechanism that surfaces the otherwise-silent Firestore SDK
 * offline failure mode: an unreachable emulator does not make
 * `connectFirestoreEmulator` throw — the client just goes offline and
 * `onSnapshot` keeps serving cached data while writes queue locally with no
 * error surfaced (see `firebase.ts`). Fired once on mount, fire-and-forget.
 */
export function useEmulatorReachability(backend: FirebaseBackend): boolean | null {
  const [reachable, setReachable] = useState<boolean | null>(null);

  useEffect(() => {
    if (backend.kind !== 'emulator') return;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), EMULATOR_PROBE_TIMEOUT_MS);

    fetch(`http://${backend.host}:${backend.firestorePort}/`, { signal: controller.signal })
      .then(() => setReachable(true))
      .catch(() => setReachable(false))
      .finally(() => clearTimeout(timeoutId));

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [backend]);

  return reachable;
}
