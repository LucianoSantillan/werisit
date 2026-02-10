/**
 * Firestore Sync Service — Types & Contracts
 * Skeleton only. No implementation.
 *
 * This is the bridge between Legend State stores and Firestore.
 * It does NOT replace AsyncStorage — both persist in parallel:
 *
 *   AsyncStorage  = speed layer  (instant cold-start reads, works offline)
 *   Firestore     = sync layer   (real-time sharing between household members)
 *   Legend State   = UI layer     (reactive, drives the components — unchanged)
 *
 * Data flow:
 *
 *   LOCAL CHANGE (user taps something):
 *     Legend State update → AsyncStorage.setItem (existing, instant)
 *                        → firestoreSync.pushDocument (new, async, fire-and-forget)
 *                        → partner sees it via their Firestore listener
 *
 *   REMOTE CHANGE (partner changed something):
 *     Firestore onSnapshot → firestoreSync calls the store's merge callback
 *                          → Legend State updates → AsyncStorage auto-saves (existing onChange)
 *                          → UI re-renders
 *
 *   COLD START:
 *     1. AsyncStorage.getItem → Legend State (instant, existing logic)
 *     2. firestoreSync.subscribe → Firestore listener starts (background)
 *     3. First snapshot arrives → merges with Legend State (overwrites stale data)
 */

import type { StoredItem } from '../../features/items/itemsStore';
import type { StoredSpace } from '../../features/spaces/spacesStore';

// ─── Types ─────────────────────────────────────────────────────

/** Any document we sync — currently items or spaces. */
export type SyncableDocument = StoredItem | StoredSpace;

/** The Firestore collections we sync, scoped under a household. */
export type SyncableCollection = 'items' | 'spaces';

/** Callback the sync service calls when remote data arrives. */
export type OnRemoteChange<T extends SyncableDocument> = (
  changes: RemoteChange<T>[],
) => void;

export interface RemoteChange<T extends SyncableDocument> {
  type: 'added' | 'modified' | 'removed';
  docId: string;
  data: T | null; // null when type === 'removed'
}

/** Return value of subscribe — call it to stop listening. */
export type Unsubscribe = () => void;

// ─── Service contract ──────────────────────────────────────────

export interface FirestoreSyncService {
  /**
   * Start a real-time listener on a collection.
   * Calls `onChange` every time a document is added, modified, or removed
   * by ANY household member (including the local user — use the
   * `isRemoteUpdate` flag in your store to skip re-pushing local changes).
   *
   * @returns Unsubscribe function to tear down the listener.
   */
  subscribe<T extends SyncableDocument>(
    householdId: string,
    collection: SyncableCollection,
    onChange: OnRemoteChange<T>,
  ): Unsubscribe;

  /**
   * Push a single document to Firestore (create or overwrite).
   * Called from your store's onChange handler for LOCAL changes only.
   * Fire-and-forget — Firestore SDK queues writes while offline.
   */
  pushDocument(
    householdId: string,
    collection: SyncableCollection,
    docId: string,
    data: SyncableDocument,
  ): Promise<void>;

  /**
   * Delete a single document from Firestore (hard delete).
   * Used when an item/space is permanently removed.
   */
  deleteDocument(
    householdId: string,
    collection: SyncableCollection,
    docId: string,
  ): Promise<void>;

  /**
   * Push many documents at once (e.g. during migration).
   * Uses Firestore batch writes (max 500 per batch).
   */
  pushBatch(
    householdId: string,
    collection: SyncableCollection,
    documents: Record<string, SyncableDocument>,
  ): Promise<void>;

  /**
   * Tear down ALL listeners. Call on sign-out or household change.
   */
  unsubscribeAll(): void;
}

// ─── Flag for loop prevention ──────────────────────────────────

/**
 * Stores set this to `true` before applying remote changes to Legend State,
 * and back to `false` right after. The onChange handler checks this flag
 * to avoid pushing remote changes back to Firestore.
 *
 * Usage in stores:
 *
 *   import { isRemoteUpdate } from '../../shared/lib/firestore-sync';
 *
 *   // In Firestore listener callback:
 *   isRemoteUpdate.value = true;
 *   spacesStore$.spaces[id].set(remoteData);
 *   isRemoteUpdate.value = false;
 *
 *   // In onChange handler:
 *   spacesStore$.onChange(() => {
 *     AsyncStorage.setItem(...);                    // always
 *     if (!isRemoteUpdate.value) {
 *       firestoreSync.pushDocument(...);            // only for local changes
 *     }
 *   });
 */
export const isRemoteUpdate = { value: false };
