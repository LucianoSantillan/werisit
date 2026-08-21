import { Space } from '../../entities';
import * as Crypto from 'expo-crypto';
import { spacesStoreHelpers, StoredSpace } from '../../entities/space/spacesStore';
import { logger } from '../../shared/lib/file-logger';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';

function stringToImageRef(uri: string | undefined): ImageRef | undefined {
  if (!uri) return undefined;
  return { id: Crypto.randomUUID(), localUri: uri, downloadUrl: null };
}

export interface CreateSpaceInput {
  name: string;
  image?: string;
  statusImage?: string;
  parentSpaceId?: string;
}

export interface UpdateSpaceInput {
  name: string;
  image?: string;
  statusImage?: string;
}

/**
 * Creates a space aggregate and persists it to the store
 * Handles ID generation and data enrichment
 */
export async function createAndPersistSpace(input: CreateSpaceInput): Promise<StoredSpace> {
  logger.info('[createAndPersistSpace] Creating space', {
    name: input.name,
    hasImage: !!input.image,
    imageUri: input.image,
    hasStatusImage: !!input.statusImage,
    statusImageUri: input.statusImage,
    parentSpaceId: input.parentSpaceId,
  });

  // Create domain aggregate
  const space = await Space.create({
    name: input.name,
    image: input.image,
    statusImage: input.statusImage,
    parentSpaceId: input.parentSpaceId,
  });

  // Generate visible ID
  const visibleId = spacesStoreHelpers.generateNextVisibleId();

  // Transform and persist — convert string images from domain to ImageRef
  const json = space.toJSON();
  const storedSpace: StoredSpace = {
    ...json,
    image: stringToImageRef(json.image),
    statusImage: stringToImageRef(json.statusImage),
    visibleId,
    createdAt: new Date().toISOString(),
  };

  logger.info('[createAndPersistSpace] Persisting space to store', {
    spaceId: storedSpace.id,
    visibleId: storedSpace.visibleId,
    name: storedSpace.name,
    hasImage: !!storedSpace.image,
    imageUri: storedSpace.image,
    hasStatusImage: !!storedSpace.statusImage,
    statusImageUri: storedSpace.statusImage,
  });

  spacesStoreHelpers.addSpace(storedSpace);

  logger.info('[createAndPersistSpace] Space created successfully', {
    spaceId: storedSpace.id,
    visibleId: storedSpace.visibleId,
  });

  return storedSpace;
}

/**
 * Updates an existing space in the store
 */
export async function updateAndPersistSpace(
  spaceId: string,
  input: UpdateSpaceInput
): Promise<void> {
  spacesStoreHelpers.updateSpace(spaceId, {
    name: input.name,
    image: stringToImageRef(input.image),
    statusImage: stringToImageRef(input.statusImage),
  });
}
