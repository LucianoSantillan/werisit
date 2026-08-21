import { itemsStore$ } from '../../entities/item/itemsStore';
import { spacesStore$ } from '../../entities/space/spacesStore';
import { accentInsensitiveIncludes } from '../../shared/utils/stringUtils';

export type FilterType = 'all' | 'retired' | 'expired';
export type OrderType = 'none' | 'deletableDate';
export type FilterScope = 'current' | 'everywhere';

export interface UseItemFiltersAndOrderingProps {
  searchQuery: string;
  currentSpaceId: string | null;
  filterType: FilterType;
  orderType: OrderType;
  filterScope: FilterScope;
  aiMatchedIds?: string[] | null;
}

export function useItemFiltersAndOrdering({
  searchQuery,
  currentSpaceId,
  filterType,
  orderType,
  filterScope,
  aiMatchedIds,
}: UseItemFiltersAndOrderingProps) {
  // Get items and spaces from store - removed useMemo to fix reactivity
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  const isSearching = searchQuery.trim().length > 0;
  const isAISearch = Array.isArray(aiMatchedIds) && aiMatchedIds.length > 0;
  const isGlobalView = isSearching || isAISearch || (filterType !== 'all' && filterScope === 'everywhere');

    // Step 2: Filter spaces - global search when searching, hierarchical otherwise
    // Note: Spaces are always hierarchical - only items are affected by filterScope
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

    // Step 3: Filter items - AI search, global search, or hierarchical
    let filteredItems;
    if (isAISearch) {
      // AI search mode - filter to matched IDs, preserving AI ordering
      const aiIdSet = new Set(aiMatchedIds);
      const allItems = Object.values(items).filter((item) => !item.deletedAt && aiIdSet.has(item.id));
      // Preserve AI relevance order
      filteredItems = aiMatchedIds!
        .map((id) => allItems.find((item) => item.id === id))
        .filter(Boolean) as typeof allItems;
    } else {
      filteredItems = Object.values(items).filter((item) => {
        // Exclude deleted items
        if (item.deletedAt) return false;

        if (isGlobalView) {
          // Global view - search all items regardless of location
          if (isSearching) {
            const nameMatch = accentInsensitiveIncludes(item.name, searchQuery);
            const descriptionMatch = item.description ? accentInsensitiveIncludes(item.description, searchQuery) : false;
            const tagsMatch = item.tags?.some(tag => accentInsensitiveIncludes(tag, searchQuery)) || false;
            return nameMatch || descriptionMatch || tagsMatch;
          } else {
            // Filter scope is 'everywhere' - show all items
            return true;
          }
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
    }

    // Step 4: Sort spaces and items by createdAt in descending order (most recent first)
    const sortedSpaces = [...filteredSpaces].sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // When AI search is active, preserve the AI relevance order
    const sortedItems = isAISearch
      ? filteredItems
      : [...filteredItems].sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

    // Step 5: Combine spaces and items for display (spaces first, then items)
    const combinedData = [
      ...sortedSpaces.map(space => ({ type: 'space' as const, data: space })),
      ...sortedItems.map(item => ({ type: 'item' as const, data: item })),
    ];

    // Step 6: Apply additional filters (retired, expired)
    let filtered = combinedData;

    if (filterType !== 'all') {
      filtered = combinedData.filter(item => {
        // Filter out spaces when filter is active - only show items
        if (item.type === 'space') {
          return false;
        }

        const now = new Date();
        const itemData = item.data;

        if (filterType === 'retired') {
          // Show items marked as retired
          if (itemData.retired !== true) return false;

          // Apply search filter if searching within retired items
          if (isSearching) {
            const nameMatch = accentInsensitiveIncludes(itemData.name, searchQuery);
            const descriptionMatch = itemData.description ? accentInsensitiveIncludes(itemData.description, searchQuery) : false;
            const tagsMatch = itemData.tags?.some(tag => accentInsensitiveIncludes(tag, searchQuery)) || false;
            return nameMatch || descriptionMatch || tagsMatch;
          }
          return true;
        }

        if (filterType === 'expired') {
          // Show items that have a deletableDate and it has passed
          if (!itemData.deletableDate) {
            return false;
          }
          const deletableDate = new Date(itemData.deletableDate);
          return deletableDate <= now;
        }

        return true;
      });
    }

    // Then, apply ordering
    if (orderType === 'deletableDate') {
      // Separate spaces and items
      const spaces = filtered.filter(item => item.type === 'space');
      const items = filtered.filter(item => item.type === 'item');

      // Sort items by deletableDate
      const sortedItems = [...items].sort((a, b) => {
        const dateA = a.data.deletableDate ? new Date(a.data.deletableDate).getTime() : Infinity;
        const dateB = b.data.deletableDate ? new Date(b.data.deletableDate).getTime() : Infinity;
        return dateA - dateB;
      });

      // Return spaces first, then sorted items
      return { filteredAndOrderedData: [...spaces, ...sortedItems] };
    }

    return { filteredAndOrderedData: filtered };
}
