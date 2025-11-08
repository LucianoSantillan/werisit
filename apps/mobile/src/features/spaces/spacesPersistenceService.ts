import { Space } from '@fordevreason/shared';
import { spacesStoreHelpers, StoredSpace } from './spacesStore';

export interface CreateSpaceInput {
  name: string;
  image?: string;
  parentSpaceId?: string;
}

export interface UpdateSpaceInput {
  name: string;
  image?: string;
}

/**
 * Creates a space aggregate and persists it to the store
 * Handles ID generation and data enrichment
 */
export async function createAndPersistSpace(input: CreateSpaceInput): Promise<StoredSpace> {
  // Create domain aggregate
  const space = await Space.create({
    name: input.name,
    image: input.image,
    parentSpaceId: input.parentSpaceId,
  });

  // Generate visible ID
  const visibleId = spacesStoreHelpers.generateNextVisibleId();

  // Transform and persist
  const storedSpace: StoredSpace = {
    ...space.toJSON(),
    visibleId,
    createdAt: new Date().toISOString(),
  };

  spacesStoreHelpers.addSpace(storedSpace);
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
    image: input.image,
  });
}
