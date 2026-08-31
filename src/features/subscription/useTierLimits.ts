import { useMemo } from 'react';
import { itemsStore$ } from '../../entities/item/itemsStore';
import { spacesStore$ } from '../../entities/space/spacesStore';
import { evaluateUsage, type ResourceUsage } from '../../shared/lib/tier-limits';
import { useSubscription } from './SubscriptionContext';

export interface TierUsageSnapshot {
  items: ResourceUsage;
  spaces: ResourceUsage;
}

/**
 * Fresh, non-memoized read of item/space usage against the effective tier
 * limit. Intended for save-time gates, where a stale (hook-memoized) count
 * could wrongly allow a write — `FirestoreSync` can add rows while a form
 * is open.
 *
 * Counts exclude soft-deleted rows (`!deletedAt`) for BOTH items and
 * spaces — `spacesStoreHelpers.getAllSpaces()` does not filter deletes
 * itself, so filtering happens here.
 */
export function readTierUsage(isEntitled: boolean): TierUsageSnapshot {
  const itemCount = Object.values(itemsStore$.items.get()).filter((item) => !item.deletedAt).length;
  const spaceCount = Object.values(spacesStore$.spaces.get()).filter((space) => !space.deletedAt).length;

  return {
    items: evaluateUsage('items', isEntitled, itemCount),
    spaces: evaluateUsage('spaces', isEntitled, spaceCount),
  };
}

/**
 * Reactive counterpart of `readTierUsage`, for `observer()`-wrapped
 * components (e.g. the permanent usage counter). Reads the stores during
 * render so Legend-State can track them, then memoizes the derived usage.
 */
export function useTierLimits(): TierUsageSnapshot {
  const { isEntitled } = useSubscription();
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  return useMemo(() => readTierUsage(isEntitled), [isEntitled, items, spaces]);
}
