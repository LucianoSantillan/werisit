/**
 * Migration feature — Types & Contracts
 * Skeleton only. No implementation.
 *
 * Handles the Firestore migration (one-time, after user creates/joins a
 * household): push all local AsyncStorage data up to Firestore + upload
 * images to Firebase Storage. After this, Firestore is the shared source of
 * truth and AsyncStorage stays as the local speed cache.
 *
 * The format migration (old string images → ImageRef, run on every app
 * start) lives in `src/entities/utils/imageMigration.ts` — it is pure and
 * consumed directly by `itemsStore`/`spacesStore`.
 */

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
