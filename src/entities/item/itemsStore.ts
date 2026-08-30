/**
 * Legend State Store for Items
 * Provides offline-first local storage with reactive state management
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  scheduleItemExpirationNotification,
  cancelItemNotification,
} from '../../features/notifications';
import { deleteImageFiles } from '../../shared/lib/image-operations';
import { log, logStorageError, logNotificationError, logImageError } from '../../shared/lib/error-logging';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';
import { imageStorage, localImageExists, getImageStoragePath } from '../../shared/lib/firebase-image-storage';
import { migrateItemImages } from '../utils/imageMigration';
import { isRemoteUpdate, firestoreSync } from '../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../shared/lib/firestore-sync';

export interface StoredItem {
  id: string;
  name: string;
  description?: string;
  images?: ImageRef[];
  tags?: string[];
  deletableDate?: string;
  spaceId?: string;
  retired?: boolean;
  createdAt: string;
  deletedAt?: string;
  quantity: number;
}

// Storage key
const STORAGE_KEY = 'itemsStore';

// Create the observable store
export const itemsStore$ = observable<{
  items: Record<string, StoredItem>;
}>({
  items: {},
});

// Load from AsyncStorage on initialization
AsyncStorage.getItem(STORAGE_KEY).then((data) => {

  // Migration helper: adds default quantity + converts string images to ImageRef
  const migrateItems = (items: Record<string, any>): Record<string, StoredItem> => {
    const migrated: Record<string, StoredItem> = {};
    for (const [id, item] of Object.entries(items)) {
      migrated[id] = {
        ...item,
        quantity: item.quantity ?? 1,
        images: migrateItemImages(item.images),
      };
    }
    return migrated;
  };

  if (data) {
    try {
      const parsed = JSON.parse(data);
      // Apply migration to ensure all items have quantity field
      const migratedData = {
        items: migrateItems(parsed.items || {}),
      };
      itemsStore$.set(migratedData);
    } catch (error) {
      logStorageError(error, 'load', 'items', {
        context: { storageKey: STORAGE_KEY },
      });
    }
  }
});

// ─── Firestore sync wiring ──────────────────────────────────────

/** Set by the sync initialization component when household is active. */
let _householdId: string | null = null;

export function setItemsHouseholdId(id: string | null) {
  _householdId = id;
}

/** Called by the sync component when remote changes arrive from Firestore. */
export function applyRemoteItemChanges(changes: RemoteChange<StoredItem>[]) {
  isRemoteUpdate.value = true;
  try {
    for (const change of changes) {
      if (change.type === 'removed') {
        itemsStore$.items[change.docId].delete();
      } else {
        // 'added' or 'modified' — merge remote data but preserve local URIs
        const remoteItem = change.data!;
        const localItem = itemsStore$.items[change.docId].get();

        // Preserve localUri from our device if we already have the image locally
        if (remoteItem.images && localItem?.images) {
          remoteItem.images = remoteItem.images.map(remoteImg => {
            const localImg = localItem.images?.find(l => l.id === remoteImg.id);
            if (localImg && localImageExists(localImg.localUri)) {
              return { ...remoteImg, localUri: localImg.localUri };
            }
            return remoteImg;
          });
        }

        itemsStore$.items[change.docId].set(remoteItem);
      }
    }
  } finally {
    isRemoteUpdate.value = false;
  }

  /**
 * Background download: for remote images that have downloadUrl but no local file.
 * Downloads the image, saves locally, and updates localUri in Legend State only
 * (does NOT push back to Firestore — localUri is device-specific).
 */
  function downloadRemoteItemImages(itemId: string) {
    const item = itemsStore$.items[itemId].get();
    if (!item?.images || item.images.length === 0) return;

    const needsDownload = item.images.filter(img => img.downloadUrl && !localImageExists(img.localUri));
    if (needsDownload.length === 0) return;

    for (const img of needsDownload) {
      imageStorage.downloadImageToLocal(img.downloadUrl!).then((localUri) => {
        // Re-read and update only the localUri
        const currentItem = itemsStore$.items[itemId].get();
        if (!currentItem?.images) return;

        isRemoteUpdate.value = true;
        try {
          const updatedImages = currentItem.images.map(i =>
            i.id === img.id ? { ...i, localUri } : i
          );
          itemsStore$.items[itemId].set({ ...currentItem, images: updatedImages });
        } finally {
          isRemoteUpdate.value = false;
        }
      }).catch((error) => {
        log.error(error, `[itemsStore] Failed to download remote image: ${img.id}`, { extra: { imageId: img.id } });
      });
    }
  }

  // After applying remote changes, download any images we don't have locally
  for (const change of changes) {
    if (change.type !== 'removed') {
      downloadRemoteItemImages(change.docId);
    }
  }
}



/** Fire-and-forget push of a single item to Firestore. */
export function pushItemToFirestore(item: StoredItem) {

  /** Strip localUri from ImageRef before pushing — localUri is device-specific. */
  function stripLocalUri(images?: ImageRef[]): ImageRef[] | undefined {
    if (!images || images.length === 0) return undefined;
    return images.map(img => ({ id: img.id, localUri: '', downloadUrl: img.downloadUrl }));
  }

  if (_householdId && !isRemoteUpdate.value) {
    const firestoreItem = { ...item, images: stripLocalUri(item.images) };
    firestoreSync.pushDocument(_householdId, 'items', item.id, firestoreItem).catch((error) => {
      log.error(error, `[itemsStore] Failed to push item to Firestore: ${item.id}`, { extra: { itemId: item.id } });
    });
  }
}

/**
 * Background upload: uploads images that don't have a downloadUrl yet.
 * After upload, updates the item locally and pushes the updated item to Firestore.
 */
function uploadItemImages(itemId: string) {
  if (!_householdId) return;
  const householdId = _householdId;

  const item = itemsStore$.items[itemId].get();
  if (!item?.images || item.images.length === 0) return;

  const pendingImages = item.images.filter(img => !img.downloadUrl && img.localUri);
  if (pendingImages.length === 0) return;

  Promise.all(
    pendingImages.map(async (img) => {
      try {
        const downloadUrl = await imageStorage.uploadImage(householdId, img.id, img.localUri);
        return { id: img.id, downloadUrl };
      } catch (error) {
        log.error(error, `[itemsStore] Failed to upload image: ${img.id}`, { extra: { imageId: img.id } });
        return null;
      }
    })
  ).then((results) => {
    const uploaded = results.filter((r): r is { id: string; downloadUrl: string } => r !== null);
    if (uploaded.length === 0) return;

    // Re-read the item (it may have changed while uploading)
    const currentItem = itemsStore$.items[itemId].get();
    if (!currentItem?.images) return;

    const updatedImages = currentItem.images.map(img => {
      const result = uploaded.find(u => u.id === img.id);
      return result ? { ...img, downloadUrl: result.downloadUrl } : img;
    });

    itemsStore$.items[itemId].set({ ...currentItem, images: updatedImages });
    pushItemToFirestore({ ...currentItem, images: updatedImages });
  });
}

// Auto-save to AsyncStorage when store changes (unchanged from before)
itemsStore$.onChange(() => {
  const data = itemsStore$.get();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((error) => {
    logStorageError(error, 'save', 'items', {
      context: { storageKey: STORAGE_KEY, itemCount: Object.keys(data.items).length },
    });
  });
});

// Helper functions to interact with the store
export const itemsStoreHelpers = {
  // Add a new item to the store
  addItem: (item: StoredItem) => {
    try {
      itemsStore$.items[item.id].set(item);
      pushItemToFirestore(item);
      uploadItemImages(item.id);

      // Schedule notification if item has deletableDate
      if (item.deletableDate) {
        scheduleItemExpirationNotification(item.id, item.name, item.deletableDate).catch((error) => {
          logNotificationError(error, 'schedule', {
            context: { itemId: item.id, itemName: item.name, deletableDate: item.deletableDate },
          });
        });
      }
    } catch (error) {
      logStorageError(error, 'save', 'item', {
        context: { itemId: item.id, itemName: item.name },
      });
      throw error;
    }
  },

  // Get all items as an array
  getAllItems: () => {
    return Object.values(itemsStore$.items.get());
  },

  // Get a single item by id
  getItem: (id: string) => {
    return itemsStore$.items[id].get();
  },

  // Update an existing item
  updateItem: (id: string, updates: Partial<Omit<StoredItem, 'id' | 'createdAt'>>) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      const updatedItem = {
        ...currentItem,
        ...updates,
      };
      itemsStore$.items[id].set(updatedItem);
      pushItemToFirestore(updatedItem);
      uploadItemImages(id);

      // Handle notification scheduling based on deletableDate changes
      if ('deletableDate' in updates) {
        if (updates.deletableDate) {
          // Schedule/reschedule notification with new date
          scheduleItemExpirationNotification(id, updatedItem.name, updates.deletableDate).catch((error) => {
            logNotificationError(error, 'schedule', {
              context: { itemId: id, itemName: updatedItem.name, deletableDate: updates.deletableDate },
            });
          });
        } else {
          // Cancel notification if deletableDate was removed
          cancelItemNotification(id).catch((error) => {
            logNotificationError(error, 'cancel', {
              context: { itemId: id, reason: 'deletableDate removed' },
            });
          });
        }
      }
    }
  },

  // Mark an item as deleted (soft delete)
  markAsDeleted: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      const deletedItem = {
        ...currentItem,
        deletedAt: new Date().toISOString(),
      };
      itemsStore$.items[id].set(deletedItem);
      pushItemToFirestore(deletedItem);

      // Cancel notification for deleted item
      cancelItemNotification(id).catch((error) => {
        logNotificationError(error, 'cancel', {
          context: { itemId: id, reason: 'item deleted' },
        });
      });

      // Clean up image files from filesystem
      if (currentItem.images && currentItem.images.length > 0) {
        deleteImageFiles(currentItem.images.map(img => img.localUri)).catch((error) => {
          logImageError(error, 'delete', {
            context: { itemId: id, imageCount: currentItem.images?.length },
          });
        });

        // Clean up images from Cloud Storage
        if (_householdId) {
          for (const img of currentItem.images) {
            imageStorage.deleteImage(getImageStoragePath(_householdId, img.id)).catch((error) => {
              logImageError(error, 'delete', {
                context: { itemId: id, imageId: img.id, operation: 'soft delete (cloud)' },
              });
            });
          }
        }
      }
    }
  },

  // Remove an item (hard delete - use with caution)
  removeItem: (id: string) => {
    const currentItem = itemsStore$.items[id].get();

    // Cancel notification before removing
    cancelItemNotification(id).catch((error) => {
      logNotificationError(error, 'cancel', {
        context: { itemId: id, reason: 'item removed (hard delete)' },
      });
    });

    // Clean up image files from filesystem
    if (currentItem && currentItem.images && currentItem.images.length > 0) {
      deleteImageFiles(currentItem.images.map(img => img.localUri)).catch((error) => {
        logImageError(error, 'delete', {
          context: { itemId: id, imageCount: currentItem.images?.length, operation: 'hard delete' },
        });
      });

      // Clean up images from Cloud Storage
      if (_householdId) {
        for (const img of currentItem.images) {
          imageStorage.deleteImage(getImageStoragePath(_householdId, img.id)).catch((error) => {
            logImageError(error, 'delete', {
              context: { itemId: id, imageId: img.id, operation: 'hard delete (cloud)' },
            });
          });
        }
      }
    }

    itemsStore$.items[id].delete();

    /** Fire-and-forget delete of a single item from Firestore. */
    function deleteItemFromFirestore(id: string) {
      if (_householdId && !isRemoteUpdate.value) {
        firestoreSync.deleteDocument(_householdId, 'items', id).catch((error) => {
          log.error(error, `[itemsStore] Failed to delete item from Firestore: ${id}`, { extra: { itemId: id } });
        });
      }
    }

    deleteItemFromFirestore(id);
  },

  // Clear all items
  clearAll: () => {
    itemsStore$.items.set({});
  },

  // Get count of active (non-deleted) items
  getCount: () => {
    return Object.values(itemsStore$.items.get()).filter((item) => !item.deletedAt).length;
  },

  // Toggle retired state
  toggleRetired: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      const updated = { ...currentItem, retired: !currentItem.retired };
      itemsStore$.items[id].set(updated);
      pushItemToFirestore(updated);
    }
  },

  // Increment item quantity
  incrementQuantity: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      const updated = { ...currentItem, quantity: currentItem.quantity + 1 };
      itemsStore$.items[id].set(updated);
      pushItemToFirestore(updated);
    }
  },

  // Decrement item quantity (minimum 0)
  decrementQuantity: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem && currentItem.quantity > 0) {
      const updated = { ...currentItem, quantity: currentItem.quantity - 1 };
      itemsStore$.items[id].set(updated);
      pushItemToFirestore(updated);
    }
  },

  // Set specific quantity
  setQuantity: (id: string, quantity: number) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      const updated = { ...currentItem, quantity: Math.max(0, quantity) };
      itemsStore$.items[id].set(updated);
      pushItemToFirestore(updated);
    }
  },
};
