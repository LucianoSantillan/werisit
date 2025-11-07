/**
 * Legend State Store for Items
 * Provides offline-first local storage with reactive state management
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  scheduleItemExpirationNotification,
  cancelItemNotification,
} from '../notifications';
import { deleteImageFiles } from '../../shared/lib/image-operations';

export interface StoredItem {
  id: string;
  name: string;
  description?: string;
  images?: string[];
  tags?: string[];
  deletableDate?: string;
  spaceId?: string;
  retired?: boolean;
  createdAt: string;
  deletedAt?: string;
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

// Load from AsyncStorage on initialization
AsyncStorage.getItem(STORAGE_KEY).then((data) => {
  if (data) {
    try {
      const parsed = JSON.parse(data);
      itemsStore$.set(parsed);
    } catch (error) {
      console.error('Failed to load items from storage:', error);
    }
  }
});

// Auto-save to AsyncStorage when store changes
itemsStore$.onChange(() => {
  const data = itemsStore$.get();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((error) => {
    console.error('Failed to save items to storage:', error);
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
          console.error('Failed to schedule notification:', error);
        });
      }
    } catch (error) {
      console.error('Failed to add item to store:', error);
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
            console.error('Failed to schedule notification:', error);
          });
        } else {
          // Cancel notification if deletableDate was removed
          cancelItemNotification(id).catch((error) => {
            console.error('Failed to cancel notification:', error);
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
        console.error('Failed to cancel notification:', error);
      });

      // Clean up image files from filesystem
      if (currentItem.images && currentItem.images.length > 0) {
        deleteImageFiles(currentItem.images).catch((error) => {
          console.error('Failed to delete item images:', error);
        });
      }
    }
  },

  // Remove an item (hard delete - use with caution)
  removeItem: (id: string) => {
    const currentItem = itemsStore$.items[id].get();

    // Cancel notification before removing
    cancelItemNotification(id).catch((error) => {
      console.error('Failed to cancel notification:', error);
    });

    // Clean up image files from filesystem
    if (currentItem && currentItem.images && currentItem.images.length > 0) {
      deleteImageFiles(currentItem.images).catch((error) => {
        console.error('Failed to delete item images:', error);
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
};
