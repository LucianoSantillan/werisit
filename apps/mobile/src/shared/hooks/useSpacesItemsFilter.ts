import { itemsStore$ } from '../../features/items/itemsStore';
import { spacesStore$ } from '../../features/spaces/spacesStore';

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
      const query = searchQuery.toLowerCase();
      const nameMatch = space.name.toLowerCase().includes(query);
      const idMatch = space.visibleId.toLowerCase().includes(query);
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
      const query = searchQuery.toLowerCase();
      const nameMatch = item.name.toLowerCase().includes(query);
      const descriptionMatch = item.description?.toLowerCase().includes(query) || false;
      const tagsMatch = item.tags?.some(tag => tag.toLowerCase().includes(query)) || false;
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

  // Combine spaces and items for display (spaces first, then items)
  const combinedData = [
    ...filteredSpaces.map(space => ({ type: 'space' as const, data: space })),
    ...filteredItems.map(item => ({ type: 'item' as const, data: item })),
  ];

  return {
    isSearching,
    filteredSpaces,
    filteredItems,
    combinedData,
  };
};