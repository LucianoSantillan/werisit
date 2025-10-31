import { useMemo } from 'react';

export type FilterType = 'all' | 'retired' | 'expired';
export type OrderType = 'none' | 'deletableDate';

export interface UseItemFiltersAndOrderingProps {
  combinedData: Array<{ type: 'space' | 'item'; data: any }>;
  filterType: FilterType;
  orderType: OrderType;
}

export function useItemFiltersAndOrdering({
  combinedData,
  filterType,
  orderType,
}: UseItemFiltersAndOrderingProps) {
  const filteredAndOrderedData = useMemo(() => {
    // First, filter the data
    let filtered = combinedData;

    if (filterType !== 'all') {
      filtered = combinedData.filter(item => {
        // Don't filter spaces, only items
        if (item.type === 'space') {
          return true;
        }

        if (filterType === 'retired') {
          return item.data.retired === true;
        }

        if (filterType === 'expired') {
          // Check if the item has a deletableDate and if it has expired
          if (!item.data.deletableDate) {
            return false;
          }
          const deletableDate = new Date(item.data.deletableDate);
          const now = new Date();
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
      return [...spaces, ...sortedItems];
    }

    return filtered;
  }, [combinedData, filterType, orderType]);

  return {
    filteredAndOrderedData,
  };
}
