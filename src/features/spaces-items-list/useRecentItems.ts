import { itemsStore$, type StoredItem } from '../../entities/item/itemsStore';

export const RECENT_ITEMS_LIMIT = 3;

/**
 * Returns the most recently created active items (not deleted, not retired),
 * newest first. Returns an empty list when `enabled` is false so callers can
 * skip the work while searching, filtering or browsing inside a space.
 */
export function useRecentItems(enabled: boolean, limit: number = RECENT_ITEMS_LIMIT): StoredItem[] {
  const items = itemsStore$.items.get();
  if (!enabled) return [];

  return Object.values(items)
    .filter((item) => !item.deletedAt && !item.retired)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}
