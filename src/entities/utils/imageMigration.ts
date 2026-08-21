/**
 * Local image format migration helpers.
 *
 * Converts old string-based image storage (a bare URI string) to the current
 * `ImageRef` shape. Pure functions — called during AsyncStorage load, before
 * setting Legend State, by both `itemsStore` and `spacesStore`.
 */

import * as Crypto from 'expo-crypto';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';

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
