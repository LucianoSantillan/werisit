import type { StoredSpace } from '../../features/spaces/spacesStore';

/**
 * Builds a breadcrumb string for an item's immediate parent space
 * @param spaceId - The ID of the space containing the item
 * @param spaces - Record of all spaces
 * @returns Formatted breadcrumb string like "SpaceName (ID: 123)" or "Home" if no space
 */
export function getItemSpaceBreadcrumb(
  spaceId: string | undefined,
  spaces: Record<string, StoredSpace>
): string {
  if (!spaceId) {
    return 'Home';
  }

  const space = spaces[spaceId];
  if (!space) {
    return 'Home';
  }

  return `${space.name} (ID: ${space.visibleId})`;
}
