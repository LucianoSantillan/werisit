/**
 * Legend State Store for Spaces
 * Provides offline-first local storage with reactive state management
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { deleteImageFile } from '../../shared/lib/image-operations';
import { logStorageError, logImageError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';
import { migrateSpaceImage } from '../migration/types';

export interface StoredSpace {
  id: string;
  visibleId: string; // Human-readable ID for physical tagging (e.g., "1", "2", "3")
  name: string;
  image?: ImageRef;
  statusImage?: ImageRef; // Image showing how full/occupied the space is
  parentSpaceId?: string;
  createdAt: string;
  deletedAt?: string;
}

interface SpacesState {
  spaces: Record<string, StoredSpace>;
}

// Storage key
const STORAGE_KEY = 'spacesStore';

// Create the observable store
export const spacesStore$ = observable<SpacesState>({
  spaces: {},
});

// Load from AsyncStorage on initialization
AsyncStorage.getItem(STORAGE_KEY).then((data) => {
  logger.info('[spacesStore] Loading spaces from AsyncStorage');

  if (data) {
    try {
      const parsed = JSON.parse(data);
      const spaceCount = Object.keys(parsed.spaces || {}).length;
      const spacesWithImages = Object.values(parsed.spaces || {}).filter((s: any) => s.image).length;

      logger.info('[spacesStore] Loaded spaces from AsyncStorage', {
        totalSpaces: spaceCount,
        spacesWithImages,
        spaces: Object.values(parsed.spaces || {}).map((s: any) => ({
          id: s.id,
          visibleId: s.visibleId,
          name: s.name,
          hasImage: !!s.image,
          imageUri: s.image,
        })),
      });

      // Migrate spaces: convert old string images to ImageRef format
      const migratedSpaces: Record<string, StoredSpace> = {};
      for (const [id, space] of Object.entries(parsed.spaces || {} as Record<string, any>)) {
        const s = space as any;
        migratedSpaces[id] = {
          ...s,
          image: migrateSpaceImage(s.image),
          statusImage: migrateSpaceImage(s.statusImage),
        };
      }
      spacesStore$.set({ spaces: migratedSpaces });

      // DEBUG: Show migration result (remove after verifying)
      const migratedList = Object.values(migratedSpaces);
      const withImages = migratedList.filter((s) => s.image || s.statusImage);
      const sample = withImages.slice(0, 2).map((s) => ({
        name: s.name,
        image: s.image,
        statusImage: s.statusImage,
      }));
      if (withImages.length > 0) {
        Alert.alert(
          `Spaces Migration (${withImages.length}/${migratedList.length} with images)`,
          JSON.stringify(sample, null, 2),
        );
      }
    } catch (error) {
      logger.error('[spacesStore] Failed to parse spaces from AsyncStorage', { error });
      logStorageError(error, 'load', 'spaces', {
        context: { storageKey: STORAGE_KEY },
      });
    }
  } else {
    logger.info('[spacesStore] No spaces data found in AsyncStorage');
  }
});

// Auto-save to AsyncStorage when store changes
spacesStore$.onChange(() => {
  const data = spacesStore$.get();
  const spaceCount = Object.keys(data.spaces).length;
  const spacesWithImages = Object.values(data.spaces).filter(s => s.image).length;

  logger.info('[spacesStore] Saving spaces to AsyncStorage', {
    totalSpaces: spaceCount,
    spacesWithImages,
    spaces: Object.values(data.spaces).map(s => ({
      id: s.id,
      visibleId: s.visibleId,
      name: s.name,
      hasImage: !!s.image,
      imageUri: s.image,
    })),
  });

  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((error) => {
    logger.error('[spacesStore] Failed to save spaces to AsyncStorage', { error, spaceCount });
    logStorageError(error, 'save', 'spaces', {
      context: { storageKey: STORAGE_KEY, spaceCount },
    });
  });
});

// Helper functions to interact with the store
export const spacesStoreHelpers = {
  // Add a new space to the store
  addSpace: (space: StoredSpace) => {
    spacesStore$.spaces[space.id].set(space);
  },

  // Get all spaces as an array
  getAllSpaces: () => {
    return Object.values(spacesStore$.spaces.get());
  },

  // Get a single space by id
  getSpace: (id: string) => {
    return spacesStore$.spaces[id].get();
  },

  // Update an existing space
  updateSpace: (id: string, updates: Partial<Omit<StoredSpace, 'id' | 'createdAt'>>) => {
    const currentSpace = spacesStore$.spaces[id].get();
    if (currentSpace) {
      spacesStore$.spaces[id].set({
        ...currentSpace,
        ...updates,
      });
    }
  },

  // Mark a space as deleted (soft delete)
  markAsDeleted: (id: string) => {
    const currentSpace = spacesStore$.spaces[id].get();
    if (currentSpace) {
      spacesStore$.spaces[id].set({
        ...currentSpace,
        deletedAt: new Date().toISOString(),
      });

      // Clean up image files from filesystem
      if (currentSpace.image) {
        deleteImageFile(currentSpace.image.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete', imageType: 'thumbnail' },
          });
        });
      }
      if (currentSpace.statusImage) {
        deleteImageFile(currentSpace.statusImage.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete', imageType: 'status' },
          });
        });
      }
    }
  },

  // Remove a space (hard delete - use with caution)
  removeSpace: (id: string) => {
    const currentSpace = spacesStore$.spaces[id].get();

    // Clean up image files from filesystem
    if (currentSpace) {
      if (currentSpace.image) {
        deleteImageFile(currentSpace.image.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'hard delete', imageType: 'thumbnail' },
          });
        });
      }
      if (currentSpace.statusImage) {
        deleteImageFile(currentSpace.statusImage.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'hard delete', imageType: 'status' },
          });
        });
      }
    }

    spacesStore$.spaces[id].delete();
  },

  // Clear all spaces
  clearAll: () => {
    spacesStore$.spaces.set({});
  },

  // Get spaces count
  getCount: () => {
    return Object.keys(spacesStore$.spaces.get()).length;
  },

  // Get child spaces of a parent space
  getChildSpaces: (parentSpaceId: string) => {
    return Object.values(spacesStore$.spaces.get()).filter(
      (space) => space.parentSpaceId === parentSpaceId && !space.deletedAt
    );
  },

  // Get root-level spaces (no parent)
  getRootSpaces: () => {
    return Object.values(spacesStore$.spaces.get()).filter(
      (space) => !space.parentSpaceId && !space.deletedAt
    );
  },

  // Get all descendant spaces recursively (children, grandchildren, etc.)
  getAllDescendantSpaceIds: (spaceId: string): string[] => {
    const allSpaces = Object.values(spacesStore$.spaces.get());
    const descendants: string[] = [];

    const findDescendants = (parentId: string) => {
      const children = allSpaces.filter(space => space.parentSpaceId === parentId);
      children.forEach(child => {
        descendants.push(child.id);
        findDescendants(child.id); // Recursively find grandchildren
      });
    };

    findDescendants(spaceId);
    return descendants;
  },

  // Generate next visible ID for a new space
  generateNextVisibleId: (): string => {
    const allSpaces = Object.values(spacesStore$.spaces.get());

    if (allSpaces.length === 0) {
      return '1';
    }

    // Find the highest numeric visible ID
    const numericIds = allSpaces
      .map(space => parseInt(space.visibleId, 10))
      .filter(num => !isNaN(num));

    if (numericIds.length === 0) {
      return '1';
    }

    const maxId = Math.max(...numericIds);
    return String(maxId + 1);
  },
};
