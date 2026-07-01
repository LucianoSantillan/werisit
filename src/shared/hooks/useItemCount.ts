import { useMemo } from 'react';
import { observer } from '@legendapp/state/react';
import { itemsStore$ } from '../../features/items/itemsStore';
import { spacesStore$ } from '../../features/spaces/spacesStore';

/**
 * Returns the total number of non-deleted items within a space and all its descendant spaces.
 * If spaceId is null, counts all non-deleted items (root view).
 */
export function useItemCount(spaceId: string | null): number {
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  return useMemo(() => {
    const allItems = Object.values(items).filter((item) => !item.deletedAt && !item.retired);

    if (spaceId === null) {
      return allItems.length;
    }

    // Collect spaceId + all descendant space IDs
    const relevantSpaceIds = new Set<string>([spaceId]);
    const queue = [spaceId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const space of Object.values(spaces)) {
        if (space.parentSpaceId === current && !space.deletedAt) {
          relevantSpaceIds.add(space.id);
          queue.push(space.id);
        }
      }
    }

    return allItems.filter((item) => item.spaceId != null && relevantSpaceIds.has(item.spaceId)).length;
  }, [items, spaces, spaceId]);
}
