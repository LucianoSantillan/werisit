import { StoredSpace, spacesStoreHelpers } from '../../features/spaces/spacesStore';
import { StoredItem } from '../../features/items/itemsStore';

export interface LocationLevel {
  space: StoredSpace;
  isFinal: boolean;
}

/**
 * Builds the complete location hierarchy path from root to the item's final location
 * @param item The item whose location path to retrieve
 * @returns Array of location levels from root (index 0) to final location (last index)
 */
export function getLocationHierarchy(item: StoredItem): LocationLevel[] {
  if (!item.spaceId) {
    return [];
  }

  const path: StoredSpace[] = [];
  const visited = new Set<string>();
  let currentSpaceId: string | undefined = item.spaceId;

  // Build path from item's space up to root
  while (currentSpaceId) {
    // Check for circular reference
    if (visited.has(currentSpaceId)) {
      break;
    }
    visited.add(currentSpaceId);

    const space = spacesStoreHelpers.getSpace(currentSpaceId);

    if (!space || space.deletedAt) {
      // Stop if space not found or deleted
      break;
    }

    path.unshift(space); // Add to beginning of array
    currentSpaceId = space.parentSpaceId;
  }

  // Convert to LocationLevel format, marking the last one as final
  return path.map((space, index) => ({
    space,
    isFinal: index === path.length - 1,
  }));
}

/**
 * Gets a breadcrumb string for the location hierarchy
 * @param item The item whose breadcrumb to generate
 * @returns String like "Room > Shelf > Box" or empty string if no location
 */
export function getLocationBreadcrumb(item: StoredItem): string {
  const hierarchy = getLocationHierarchy(item);
  if (hierarchy.length === 0) {
    return '';
  }
  return hierarchy.map(level => level.space.name).join(' > ');
}
