import type { StoredSpace } from './spacesStore';

/**
 * Builds the full hierarchical path for a space
 * @param spaceId - The ID of the space
 * @param spaces - Record of all spaces
 * @returns Array of spaces from root to the target space
 */
export function buildSpacePath(
  spaceId: string,
  spaces: Record<string, StoredSpace>
): StoredSpace[] {
  const path: StoredSpace[] = [];
  let currentSpaceId: string | undefined = spaceId;

  // Build path from target space back to root
  while (currentSpaceId) {
    const space: StoredSpace | undefined = spaces[currentSpaceId];
    if (!space) break;

    path.unshift(space); // Add to beginning to get root-to-leaf order
    currentSpaceId = space.parentSpaceId;
  }

  return path;
}

/**
 * Builds a breadcrumb string for an item's containing space with full path
 * @param spaceId - The ID of the space containing the item
 * @param spaces - Record of all spaces
 * @returns Formatted breadcrumb string like "Parent → Child (ID: 123)" or "Home" if no space
 */
export function getItemSpaceBreadcrumb(
  spaceId: string | undefined,
  spaces: Record<string, StoredSpace>
): string {
  if (!spaceId) {
    return 'Home';
  }

  const path = buildSpacePath(spaceId, spaces);
  if (path.length === 0) {
    return 'Home';
  }

  // Format as "Space1 → Space2 → Space3 (ID: visibleId)"
  const pathNames = path.map(s => s.name).join(' → ');
  const lastSpace = path[path.length - 1];

  return `${pathNames} (ID: ${lastSpace.visibleId})`;
}

/**
 * Builds a breadcrumb string for a space's parent path (excludes the space itself)
 * @param spaceId - The ID of the space
 * @param spaces - Record of all spaces
 * @returns Formatted breadcrumb string like "Parent1 → Parent2" or undefined if top-level
 */
export function getSpaceParentPath(
  spaceId: string,
  spaces: Record<string, StoredSpace>
): string | undefined {
  const space = spaces[spaceId];
  if (!space || !space.parentSpaceId) {
    return undefined; // Top-level space, no parent path
  }

  const path = buildSpacePath(space.parentSpaceId, spaces);
  if (path.length === 0) {
    return undefined;
  }

  // Format as "Parent1 → Parent2"
  return path.map(s => s.name).join(' → ');
}

/**
 * Builds a names-only path for a destination, e.g. "Kitchen › Pantry › Drawer 2".
 * @param spaceId - Destination space ID, or null for Home
 * @param spaces - Record of all spaces
 * @param homeLabel - Already-translated label used for Home (also when the space no longer exists)
 */
export function getSpacePathLabel(
  spaceId: string | null,
  spaces: Record<string, StoredSpace>,
  homeLabel: string
): string {
  if (!spaceId) {
    return homeLabel;
  }

  const path = buildSpacePath(spaceId, spaces);
  if (path.length === 0) {
    return homeLabel;
  }

  return path.map(s => s.name).join(' › ');
}
