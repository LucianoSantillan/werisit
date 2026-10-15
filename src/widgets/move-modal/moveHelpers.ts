export interface MovableItem {
  spaceId?: string | null;
}

export interface PlannedItemMove {
  id: string;
  previousSpaceId: string | null;
}

export interface ItemMovePlan {
  moved: PlannedItemMove[];
  unchanged: string[];
}

/**
 * Splits the selected items into the ones that would actually change space and
 * the ones already at the target. Unknown ids are ignored. `null` means Home.
 */
export function planItemMoves(
  itemIds: string[],
  targetSpaceId: string | null,
  getItem: (id: string) => MovableItem | undefined,
): ItemMovePlan {
  const moved: PlannedItemMove[] = [];
  const unchanged: string[] = [];

  for (const id of itemIds) {
    const item = getItem(id);
    if (!item) continue;

    const previousSpaceId = item.spaceId || null;
    if (previousSpaceId === targetSpaceId) {
      unchanged.push(id);
    } else {
      moved.push({ id, previousSpaceId });
    }
  }

  return { moved, unchanged };
}

/**
 * Returns the space all selected items share (`null` = Home), or `undefined`
 * when they live in different places or none of them exist.
 */
export function getSharedSpaceId(
  itemIds: string[],
  getItem: (id: string) => MovableItem | undefined,
): string | null | undefined {
  let shared: string | null | undefined;

  for (const id of itemIds) {
    const item = getItem(id);
    if (!item) continue;

    const spaceId = item.spaceId || null;
    if (shared === undefined) {
      shared = spaceId;
    } else if (shared !== spaceId) {
      return undefined;
    }
  }

  return shared;
}

/**
 * Restores each item to the space it had before the move. The updater is
 * injected so this module stays free of store imports.
 */
export function undoItemMoves(
  moved: PlannedItemMove[],
  updateItem: (id: string, updates: { spaceId: string | undefined }) => void,
): void {
  moved.forEach(({ id, previousSpaceId }) => {
    updateItem(id, { spaceId: previousSpaceId || undefined });
  });
}
