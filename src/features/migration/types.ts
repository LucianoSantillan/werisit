/**
 * Migration feature — Types & Contracts
 * Skeleton only. No implementation.
 *
 * Handles two kinds of migration:
 *
 * 1. FORMAT MIGRATION (local-only, runs on every app start):
 *    Old AsyncStorage data (string images) → new format (ImageRef images).
 *    Same pattern as the existing `migrateItems` for the quantity field.
 *
 * 2. FIRESTORE MIGRATION (one-time, after user creates/joins a household):
 *    Push all local AsyncStorage data up to Firestore + upload images to
 *    Firebase Storage. After this, Firestore is the shared source of truth
 *    and AsyncStorage stays as the local speed cache.
 */

import * as Crypto from 'expo-crypto';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';

// ─── Format migration (local) ──────────────────────────────────

function isImageRef(value: unknown): value is ImageRef {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'localUri' in value
  );
}

function stringToImageRef(uri: string): ImageRef {
  return {
    id: Crypto.randomUUID(),
    localUri: uri,
    downloadUrl: null,
  };
}

/**
 * Convert old string-based images to ImageRef format.
 * Called during AsyncStorage load, before setting Legend State.
 *
 * If images are already ImageRef[] → returns as-is.
 * If images are string[] (old format) → wraps each in an ImageRef
 * with a generated id, the string as localUri, and downloadUrl: null.
 */
export function migrateItemImages(
  images: unknown[] | undefined,
): ImageRef[] | undefined {
  if (!images || images.length === 0) return undefined;

  // Already migrated
  if (isImageRef(images[0])) return images as ImageRef[];

  // Old format: string[]
  return (images as string[]).filter(Boolean).map(stringToImageRef);
}

/**
 * Convert old string-based image to ImageRef format for spaces.
 * Same logic but for a single image field instead of an array.
 */
export function migrateSpaceImage(
  image: unknown | undefined,
): ImageRef | undefined {
  if (!image) return undefined;

  // Already migrated
  if (isImageRef(image)) return image;

  // Old format: bare string
  if (typeof image === 'string') return stringToImageRef(image);

  return undefined;
}

// ─── Firestore migration (one-time) ────────────────────────────

export type MigrationStatus =
  | 'not_needed'   // no local data, or already migrated
  | 'pending'      // local data exists, hasn't been pushed to Firestore yet
  | 'in_progress'  // currently uploading
  | 'completed'    // done
  | 'failed';      // something went wrong, can retry

export interface MigrationProgress {
  status: MigrationStatus;
  /** Total items + spaces to migrate */
  total: number;
  /** How many have been pushed so far */
  completed: number;
  /** If status === 'failed', the error message */
  error?: string;
}

export interface MigrationService {
  /**
   * Check whether there's local data that needs to be pushed to Firestore.
   * Returns 'not_needed' if already migrated or no local data exists.
   */
  checkMigrationStatus(): Promise<MigrationStatus>;

  /**
   * Run the full migration:
   *   1. Read all items/spaces from AsyncStorage
   *   2. Upload local images to Firebase Storage (get download URLs)
   *   3. Batch-write items/spaces to Firestore under the household
   *   4. Mark migration as completed
   *
   * @param householdId - the household to migrate data into
   * @param onProgress  - called as each document is migrated
   */
  migrateToFirestore(
    householdId: string,
    onProgress?: (progress: MigrationProgress) => void,
  ): Promise<void>;
}
