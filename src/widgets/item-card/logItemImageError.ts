import type { ImageErrorEventData, NativeSyntheticEvent } from 'react-native';
import { logger } from '../../shared/lib/file-logger';
import type { StoredItem } from '../../entities/item/itemsStore';

/**
 * Logs a failed item thumbnail load. Missing local files are expected when an
 * image still has to be downloaded by the image sync service, so callers must
 * not remove the image on error.
 */
export function logItemImageError(item: StoredItem, error: NativeSyntheticEvent<ImageErrorEventData>): void {
  const errorMessage = error.nativeEvent.error?.toString() || '';
  const isFileNotFound = errorMessage.includes('ENOENT') || errorMessage.includes('No such file or directory');

  logger.error('[ItemCard] Image failed to load', {
    itemId: item.id,
    itemName: item.name,
    imageUri: item.images?.[0]?.localUri,
    error: errorMessage,
    isFileNotFound,
  });
}
