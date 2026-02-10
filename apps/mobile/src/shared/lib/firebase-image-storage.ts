/**
 * Firebase Image Storage Service — Types & Contracts
 * Skeleton only. No implementation.
 *
 * Images are always LOCAL-FIRST:
 *   - The app always displays images from local file:// URIs (fast, no network)
 *   - Firebase Storage is only used as a relay so the partner can get the image
 *
 * Flow for LOCAL user (who took/picked the image):
 *   1. Compress + save to local filesystem (existing image-operations.ts — unchanged)
 *   2. Show image immediately from local URI
 *   3. In the background, upload to Firebase Storage
 *   4. Store BOTH the localUri AND the downloadUrl in Firestore document
 *
 * Flow for REMOTE user (partner's device receives the image via Firestore sync):
 *   1. Firestore listener delivers the document with { localUri: "...", downloadUrl: "https://..." }
 *   2. localUri won't exist on this device → download from downloadUrl
 *   3. Save to local filesystem → now this device also has a local file
 *   4. Update the local Legend State with the new local URI
 *   5. From now on, this device serves the image locally too
 *
 * Why images have IDs:
 *   Without IDs, when a partner adds/removes/replaces an image, the receiving
 *   device can only see the full array changed — it can't tell WHICH image was
 *   added, deleted, or replaced. IDs let us diff properly and avoid re-downloading
 *   images we already have.
 */

// ─── Types ─────────────────────────────────────────────────────

export interface ImageRef {
  /** Stable UUID — same across all devices. Used to diff add/remove/replace. */
  id: string;
  /** Local file:// URI on THIS device. Always used for display. NOT synced to Firestore. */
  localUri: string;
  /**
   * Firebase Storage download URL. Used by partner's device to fetch the image.
   * null means the image hasn't been uploaded yet (e.g. just created, or migrated
   * from old format and pending upload).
   */
  downloadUrl: string | null;
}

// ─── Migration helper type ─────────────────────────────────────

/**
 * Old format: images were bare URI strings.
 * Used by the migration function to detect and convert.
 *
 *   if (typeof images[0] === 'string') → old format, needs migration
 *   if (typeof images[0] === 'object') → already ImageRef
 */
export type LegacyImageField = string[] | ImageRef[];

// ─── Service contract ──────────────────────────────────────────

export interface FirebaseImageStorageService {
  /**
   * Upload a local image to Firebase Storage (background, fire-and-forget).
   * Returns the download URL to be stored alongside the localUri in Firestore.
   */
  uploadImage(householdId: string, localUri: string): Promise<string>;

  /**
   * Download a remote image to local filesystem.
   * Called when a partner's image arrives via Firestore sync and
   * we don't have it locally yet.
   * Returns the new local file:// URI.
   */
  downloadImageToLocal(downloadUrl: string): Promise<string>;

  /**
   * Delete an image from Firebase Storage.
   * Called when an item/space image is removed or the item is hard-deleted.
   */
  deleteImage(downloadUrl: string): Promise<void>;

  /**
   * Delete multiple images from Firebase Storage at once.
   */
  deleteImages(downloadUrls: string[]): Promise<void>;
}
