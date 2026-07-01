import { itemsStore$ } from '../../features/items/itemsStore';
import { spacesStore$ } from '../../features/spaces/spacesStore';
import { accentInsensitiveIncludes } from '../utils/stringUtils';

interface UseSpacesItemsFilterParams {
  searchQuery: string;
  currentSpaceId: string | null;
}

export const useSpacesItemsFilter = ({
  searchQuery,
  currentSpaceId,
}: UseSpacesItemsFilterParams) => {
  // Get items and spaces from store
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();
  const isSearching = searchQuery.trim().length > 0;

  // Filter spaces - global search when searching, hierarchical when not
  const filteredSpaces = Object.values(spaces).filter((space) => {
    // Exclude deleted spaces
    if (space.deletedAt) return false;

    if (isSearching) {
      // Global search - search all spaces regardless of hierarchy
      const nameMatch = accentInsensitiveIncludes(space.name, searchQuery);
      const idMatch = accentInsensitiveIncludes(space.visibleId, searchQuery);
      return nameMatch || idMatch;
    } else {
      // Hierarchical navigation - show only spaces in current location
      if (currentSpaceId === null) {
        // At root level, show only spaces without a parent
        return !space.parentSpaceId;
      } else {
        // Inside a space, show only direct children
        return space.parentSpaceId === currentSpaceId;
      }
    }
  });

  // Filter items - global search when searching, hierarchical when not
  const filteredItems = Object.values(items).filter((item) => {
    // Exclude deleted items
    if (item.deletedAt) return false;

    if (isSearching) {
      // Global search - search all items regardless of location
      const nameMatch = accentInsensitiveIncludes(item.name, searchQuery);
      const descriptionMatch = item.description ? accentInsensitiveIncludes(item.description, searchQuery) : false;
      const tagsMatch = item.tags?.some(tag => accentInsensitiveIncludes(tag, searchQuery)) || false;
      return nameMatch || descriptionMatch || tagsMatch;
    } else {
      // Hierarchical navigation - show only items in current space
      if (currentSpaceId === null) {
        // At root level, show only items without a space
        return !item.spaceId;
      } else {
        // Inside a space, show only items in this space
        return item.spaceId === currentSpaceId;
      }
    }
  });

  // Sort spaces and items by createdAt in descending order (most recent first)
  const sortedSpaces = [...filteredSpaces].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Combine spaces and items for display (spaces first, then items)
  const combinedData = [
    ...sortedSpaces.map(space => ({ type: 'space' as const, data: space })),
    ...sortedItems.map(item => ({ type: 'item' as const, data: item })),
  ];

  return {
    isSearching,
    filteredSpaces,
    filteredItems,
    combinedData,
  };
};