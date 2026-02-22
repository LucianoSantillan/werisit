/**
 * Firestore Sync Service — Types, Contracts & Implementation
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

import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import * as Sentry from '@sentry/react-native';
import { db } from './firebase';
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
  subscribe<T extends SyncableDocument>(
    householdId: string,
    collection: SyncableCollection,
    onChange: OnRemoteChange<T>,
  ): Unsubscribe;

  pushDocument(
    householdId: string,
    collection: SyncableCollection,
    docId: string,
    data: SyncableDocument,
  ): Promise<void>;

  deleteDocument(
    householdId: string,
    collection: SyncableCollection,
    docId: string,
  ): Promise<void>;

  pushBatch(
    householdId: string,
    collection: SyncableCollection,
    documents: Record<string, SyncableDocument>,
  ): Promise<void>;

  unsubscribeAll(): void;
}

// ─── Flag for loop prevention ──────────────────────────────────

/**
 * Stores set this to `true` before applying remote changes to Legend State,
 * and back to `false` right after. The onChange handler checks this flag
 * to avoid pushing remote changes back to Firestore.
 */
export const isRemoteUpdate = { value: false };

// ─── Implementation ────────────────────────────────────────────

/** Builds the Firestore collection path: households/{id}/{collection} */
function getCollectionPath(householdId: string, col: SyncableCollection): string {
  return `households/${householdId}/${col}`;
}

/** Strips undefined fields from an object — Firestore rejects undefined values. */
function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const cleaned = {} as any;
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

class FirestoreSyncServiceImpl implements FirestoreSyncService {
  private listeners: Unsubscribe[] = [];

  subscribe<T extends SyncableDocument>(
    householdId: string,
    col: SyncableCollection,
    onChange: OnRemoteChange<T>,
  ): Unsubscribe {
    const colRef = collection(db, getCollectionPath(householdId, col));

    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const changes: RemoteChange<T>[] = snapshot.docChanges().map((change) => ({
        type: change.type,
        docId: change.doc.id,
        data: change.type === 'removed' ? null : (change.doc.data() as T),
      }));

      if (changes.length > 0) {
        onChange(changes);
      }
    }, (error) => {
      console.error(`[firestoreSync] Snapshot error on ${col}:`, error);
      Sentry.captureException(error, { extra: { collection: col } });
    });

    this.listeners.push(unsubscribe);

    // Return an unsubscribe that also removes from our tracked list
    return () => {
      unsubscribe();
      this.listeners = this.listeners.filter((fn) => fn !== unsubscribe);
    };
  }

  async pushDocument(
    householdId: string,
    col: SyncableCollection,
    docId: string,
    data: SyncableDocument,
  ): Promise<void> {
    const docRef = doc(db, getCollectionPath(householdId, col), docId);
    await setDoc(docRef, stripUndefined(data));
  }

  async deleteDocument(
    householdId: string,
    col: SyncableCollection,
    docId: string,
  ): Promise<void> {
    const docRef = doc(db, getCollectionPath(householdId, col), docId);
    await deleteDoc(docRef);
  }

  async pushBatch(
    householdId: string,
    col: SyncableCollection,
    documents: Record<string, SyncableDocument>,
  ): Promise<void> {
    const entries = Object.entries(documents);
    // Firestore batch limit is 500 operations
    const BATCH_SIZE = 500;

    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const chunk = entries.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);

      for (const [docId, data] of chunk) {
        const docRef = doc(db, getCollectionPath(householdId, col), docId);
        batch.set(docRef, stripUndefined(data));
      }

      await batch.commit();
    }
  }

  unsubscribeAll(): void {
    for (const unsub of this.listeners) {
      unsub();
    }
    this.listeners = [];
  }
}

/** Singleton instance used throughout the app. */
export const firestoreSync: FirestoreSyncService = new FirestoreSyncServiceImpl();
