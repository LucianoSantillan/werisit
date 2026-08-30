/**
 * Legend State Store for Spaces
 * Provides offline-first local storage with reactive state management
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteImageFile } from '../../shared/lib/image-operations';
import { log, logStorageError, logImageError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';
import { imageStorage, localImageExists, getImageStoragePath } from '../../shared/lib/firebase-image-storage';
import { migrateSpaceImage } from '../utils/imageMigration';
import { isRemoteUpdate, firestoreSync } from '../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../shared/lib/firestore-sync';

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

// ─── Firestore sync wiring ──────────────────────────────────────

/** Set by the sync initialization component when household is active. */
let _householdId: string | null = null;

export function setSpacesHouseholdId(id: string | null) {
  _householdId = id;
}

/** Called by the sync component when remote changes arrive from Firestore. */
export function applyRemoteSpaceChanges(changes: RemoteChange<StoredSpace>[]) {
  isRemoteUpdate.value = true;
  try {
    for (const change of changes) {
      if (change.type === 'removed') {
        spacesStore$.spaces[change.docId].delete();
      } else {
        const remoteSpace = change.data!;
        const localSpace = spacesStore$.spaces[change.docId].get();

        // Preserve localUri from our device if we already have the image locally
        if (remoteSpace.image && localSpace?.image?.id === remoteSpace.image.id && localImageExists(localSpace.image.localUri)) {
          remoteSpace.image = { ...remoteSpace.image, localUri: localSpace.image.localUri };
        }
        if (remoteSpace.statusImage && localSpace?.statusImage?.id === remoteSpace.statusImage.id && localImageExists(localSpace.statusImage.localUri)) {
          remoteSpace.statusImage = { ...remoteSpace.statusImage, localUri: localSpace.statusImage.localUri };
        }

        spacesStore$.spaces[change.docId].set(remoteSpace);
      }
    }
  } finally {
    isRemoteUpdate.value = false;
  }

  // After applying remote changes, download any images we don't have locally
  for (const change of changes) {
    if (change.type !== 'removed') {
      downloadRemoteSpaceImages(change.docId);
    }
  }
}

/** Strip localUri from a single ImageRef before pushing to Firestore. */
function stripImageLocalUri(img?: ImageRef): ImageRef | undefined {
  if (!img) return undefined;
  return { id: img.id, localUri: '', downloadUrl: img.downloadUrl };
}

/** Fire-and-forget push of a single space to Firestore. */
function pushSpaceToFirestore(space: StoredSpace) {
  if (_householdId && !isRemoteUpdate.value) {
    const firestoreSpace = {
      ...space,
      image: stripImageLocalUri(space.image),
      statusImage: stripImageLocalUri(space.statusImage),
    };
    firestoreSync.pushDocument(_householdId, 'spaces', space.id, firestoreSpace).catch((error) => {
      log.error(error, `[spacesStore] Failed to push space to Firestore: ${space.id}`, { extra: { spaceId: space.id } });
    });
  }
}

/** Fire-and-forget delete of a single space from Firestore. */
function deleteSpaceFromFirestore(id: string) {
  if (_householdId && !isRemoteUpdate.value) {
    firestoreSync.deleteDocument(_householdId, 'spaces', id).catch((error) => {
      log.error(error, `[spacesStore] Failed to delete space from Firestore: ${id}`, { extra: { spaceId: id } });
    });
  }
}

/**
 * Background upload: uploads space images that don't have a downloadUrl yet.
 * After upload, updates the space locally and pushes to Firestore.
 */
function uploadSpaceImages(spaceId: string) {
  if (!_householdId) return;
  const householdId = _householdId;

  const space = spacesStore$.spaces[spaceId].get();
  if (!space) return;

  const toUpload: { field: 'image' | 'statusImage'; img: ImageRef }[] = [];
  if (space.image && !space.image.downloadUrl && space.image.localUri) {
    toUpload.push({ field: 'image', img: space.image });
  }
  if (space.statusImage && !space.statusImage.downloadUrl && space.statusImage.localUri) {
    toUpload.push({ field: 'statusImage', img: space.statusImage });
  }
  if (toUpload.length === 0) return;

  Promise.all(
    toUpload.map(async ({ field, img }) => {
      try {
        const downloadUrl = await imageStorage.uploadImage(householdId, img.id, img.localUri);
        return { field, id: img.id, downloadUrl };
      } catch (error) {
        log.error(error, `[spacesStore] Failed to upload space image: ${img.id}`, { extra: { imageId: img.id } });
        return null;
      }
    })
  ).then((results) => {
    const uploaded = results.filter((r): r is { field: 'image' | 'statusImage'; id: string; downloadUrl: string } => r !== null);
    if (uploaded.length === 0) return;

    const currentSpace = spacesStore$.spaces[spaceId].get();
    if (!currentSpace) return;

    const updates: Partial<StoredSpace> = {};
    for (const { field, id, downloadUrl } of uploaded) {
      const current = currentSpace[field];
      if (current && current.id === id) {
        updates[field] = { ...current, downloadUrl };
      }
    }

    const updatedSpace = { ...currentSpace, ...updates };
    spacesStore$.spaces[spaceId].set(updatedSpace);
    pushSpaceToFirestore(updatedSpace);
  });
}

/**
 * Background download: for remote space images that have downloadUrl but no local file.
 */
function downloadRemoteSpaceImages(spaceId: string) {
  const space = spacesStore$.spaces[spaceId].get();
  if (!space) return;

  const toDownload: { field: 'image' | 'statusImage'; img: ImageRef }[] = [];
  if (space.image?.downloadUrl && !localImageExists(space.image.localUri)) {
    toDownload.push({ field: 'image', img: space.image });
  }
  if (space.statusImage?.downloadUrl && !localImageExists(space.statusImage.localUri)) {
    toDownload.push({ field: 'statusImage', img: space.statusImage });
  }
  if (toDownload.length === 0) return;

  for (const { field, img } of toDownload) {
    imageStorage.downloadImageToLocal(img.downloadUrl!).then((localUri) => {
      const currentSpace = spacesStore$.spaces[spaceId].get();
      if (!currentSpace) return;

      const currentImg = currentSpace[field];
      if (!currentImg || currentImg.id !== img.id) return;

      isRemoteUpdate.value = true;
      try {
        spacesStore$.spaces[spaceId].set({
          ...currentSpace,
          [field]: { ...currentImg, localUri },
        });
      } finally {
        isRemoteUpdate.value = false;
      }
    }).catch((error) => {
      log.error(error, `[spacesStore] Failed to download remote image: ${img.id}`, { extra: { imageId: img.id } });
    });
  }
}

// Auto-save to AsyncStorage when store changes
spacesStore$.onChange(() => {
  const data = spacesStore$.get();
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((error) => {
    logStorageError(error, 'save', 'spaces', {
      context: { storageKey: STORAGE_KEY, spaceCount: Object.keys(data.spaces).length },
    });
  });
});

// Helper functions to interact with the store
export const spacesStoreHelpers = {
  // Add a new space to the store
  addSpace: (space: StoredSpace) => {
    spacesStore$.spaces[space.id].set(space);
    pushSpaceToFirestore(space);
    uploadSpaceImages(space.id);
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
      const updated = { ...currentSpace, ...updates };
      spacesStore$.spaces[id].set(updated);
      pushSpaceToFirestore(updated);
      uploadSpaceImages(id);
    }
  },

  // Mark a space as deleted (soft delete)
  markAsDeleted: (id: string) => {
    const currentSpace = spacesStore$.spaces[id].get();
    if (currentSpace) {
      const deletedSpace = {
        ...currentSpace,
        deletedAt: new Date().toISOString(),
      };
      spacesStore$.spaces[id].set(deletedSpace);
      pushSpaceToFirestore(deletedSpace);

      // Clean up image files from filesystem
      if (currentSpace.image) {
        deleteImageFile(currentSpace.image.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete', imageType: 'thumbnail' },
          });
        });
        if (_householdId) {
          imageStorage.deleteImage(getImageStoragePath(_householdId, currentSpace.image.id)).catch((error) => {
            logImageError(error, 'delete', {
              context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete (cloud)', imageType: 'thumbnail' },
            });
          });
        }
      }
      if (currentSpace.statusImage) {
        deleteImageFile(currentSpace.statusImage.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete', imageType: 'status' },
          });
        });
        if (_householdId) {
          imageStorage.deleteImage(getImageStoragePath(_householdId, currentSpace.statusImage.id)).catch((error) => {
            logImageError(error, 'delete', {
              context: { spaceId: id, spaceName: currentSpace.name, operation: 'soft delete (cloud)', imageType: 'status' },
            });
          });
        }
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
        if (_householdId) {
          imageStorage.deleteImage(getImageStoragePath(_householdId, currentSpace.image.id)).catch((error) => {
            logImageError(error, 'delete', {
              context: { spaceId: id, spaceName: currentSpace.name, operation: 'hard delete (cloud)', imageType: 'thumbnail' },
            });
          });
        }
      }
      if (currentSpace.statusImage) {
        deleteImageFile(currentSpace.statusImage.localUri).catch((error) => {
          logImageError(error, 'delete', {
            context: { spaceId: id, spaceName: currentSpace.name, operation: 'hard delete', imageType: 'status' },
          });
        });
        if (_householdId) {
          imageStorage.deleteImage(getImageStoragePath(_householdId, currentSpace.statusImage.id)).catch((error) => {
            logImageError(error, 'delete', {
              context: { spaceId: id, spaceName: currentSpace.name, operation: 'hard delete (cloud)', imageType: 'status' },
            });
          });
        }
      }
    }

    spacesStore$.spaces[id].delete();
    deleteSpaceFromFirestore(id);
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
