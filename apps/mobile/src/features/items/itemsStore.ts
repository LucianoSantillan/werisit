/**
 * Legend State Store for Items
 * Provides offline-first local storage with reactive state management
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import {
  scheduleItemExpirationNotification,
  cancelItemNotification,
} from '../notifications';
import { deleteImageFiles } from '../../shared/lib/image-operations';
import { logStorageError, logNotificationError, logImageError } from '../../shared/lib/error-logging';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';
import { migrateItemImages } from '../migration/types';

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

interface ItemsState {
  items: Record<string, StoredItem>;
}

// Storage key
const STORAGE_KEY = 'itemsStore';

// Create the observable store
export const itemsStore$ = observable<ItemsState>({
  items: {},
});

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

// Load from AsyncStorage on initialization
AsyncStorage.getItem(STORAGE_KEY).then((data) => {
  if (data) {
    try {
      const parsed = JSON.parse(data);
      // Apply migration to ensure all items have quantity field
      const migratedData = {
        items: migrateItems(parsed.items || {}),
      };
      itemsStore$.set(migratedData);

      // DEBUG: Show migration result (remove after verifying)
      const allItems = Object.values(migratedData.items);
      const itemsWithImages = allItems.filter((item) => item.images && item.images.length > 0);
      const sample = itemsWithImages.slice(0, 2).map((item) => ({
        name: item.name,
        images: item.images,
      }));
      if (itemsWithImages.length > 0) {
        Alert.alert(
          `Items Migration (${itemsWithImages.length}/${allItems.length} with images)`,
          JSON.stringify(sample, null, 2),
        );
      }
    } catch (error) {
      logStorageError(error, 'load', 'items', {
        context: { storageKey: STORAGE_KEY },
      });
    }
  }
});

// Auto-save to AsyncStorage when store changes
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
      itemsStore$.items[id].set({
        ...currentItem,
        deletedAt: new Date().toISOString(),
      });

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
    }

    itemsStore$.items[id].delete();
  },

  // Clear all items
  clearAll: () => {
    itemsStore$.items.set({});
  },

  // Get items count
  getCount: () => {
    return Object.keys(itemsStore$.items.get()).length;
  },

  // Toggle retired state
  toggleRetired: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      itemsStore$.items[id].set({
        ...currentItem,
        retired: !currentItem.retired,
      });
    }
  },

  // Increment item quantity
  incrementQuantity: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      itemsStore$.items[id].set({
        ...currentItem,
        quantity: currentItem.quantity + 1,
      });
    }
  },

  // Decrement item quantity (minimum 0)
  decrementQuantity: (id: string) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem && currentItem.quantity > 0) {
      itemsStore$.items[id].set({
        ...currentItem,
        quantity: currentItem.quantity - 1,
      });
    }
  },

  // Set specific quantity
  setQuantity: (id: string, quantity: number) => {
    const currentItem = itemsStore$.items[id].get();
    if (currentItem) {
      itemsStore$.items[id].set({
        ...currentItem,
        quantity: Math.max(0, quantity), // Ensure non-negative
      });
    }
  },
};
