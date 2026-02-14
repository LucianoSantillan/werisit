/**
 * Firebase Image Storage Service — Types, Contracts & Implementation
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

import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { File, Directory, Paths } from 'expo-file-system';
import { storage } from './firebase';
import { logger } from './file-logger';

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
  uploadImage(householdId: string, imageId: string, localUri: string): Promise<string>;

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
  deleteImage(storagePath: string): Promise<void>;
}

// ─── Implementation ────────────────────────────────────────────

class FirebaseImageStorageServiceImpl implements FirebaseImageStorageService {

  async uploadImage(householdId: string, imageId: string, localUri: string): Promise<string> {
    const storagePath = `households/${householdId}/images/${imageId}.jpg`;
    logger.info('[imageStorage] Uploading image', { storagePath, localUri });

    // Convert local file to blob via fetch — most reliable approach on React Native
    const response = await fetch(localUri);
    const blob = await response.blob();

    const storageRef = ref(storage, storagePath);
    await uploadBytesResumable(storageRef, blob, { contentType: 'image/jpeg' });

    const downloadUrl = await getDownloadURL(storageRef);
    logger.info('[imageStorage] Upload complete', { storagePath, downloadUrl });
    return downloadUrl;
  }

  async downloadImageToLocal(downloadUrl: string): Promise<string> {
    logger.info('[imageStorage] Downloading image', { downloadUrl });

    // Ensure images directory exists
    const imagesDir = new Directory(Paths.document, 'images');
    if (!imagesDir.exists) {
      imagesDir.create();
    }

    const filename = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const destFile = new File(imagesDir, filename);

    // Fetch the image from Firebase Storage URL
    const response = await fetch(downloadUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    destFile.write(new Uint8Array(arrayBuffer));

    logger.info('[imageStorage] Downloaded to local', { uri: destFile.uri });
    return destFile.uri;
  }

  async deleteImage(storagePath: string): Promise<void> {
    try {
      logger.info('[imageStorage] Deleting image', { storagePath });
      const storageRef = ref(storage, storagePath);
      await deleteObject(storageRef);
      logger.info('[imageStorage] Deleted successfully');
    } catch (error: any) {
      // Ignore "object not found" — already deleted
      if (error?.code === 'storage/object-not-found') {
        logger.info('[imageStorage] Image already deleted');
        return;
      }
      throw error;
    }
  }
}

/** Singleton instance used throughout the app. */
export const imageStorage: FirebaseImageStorageService = new FirebaseImageStorageServiceImpl();

// ─── Helper: get storage path from imageRef for deletion ───────

/** Builds the Firebase Storage path for an image. */
export function getImageStoragePath(householdId: string, imageId: string): string {
  return `households/${householdId}/images/${imageId}.jpg`;
}

// ─── Helper: check if a local file exists ──────────────────────

export function localImageExists(localUri: string): boolean {
  try {
    if (!localUri) return false;
    const file = new File(localUri);
    return file.exists;
  } catch {
    return false;
  }
}
