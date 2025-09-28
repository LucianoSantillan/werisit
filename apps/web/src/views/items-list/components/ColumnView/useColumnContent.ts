import { useItems, useSpaces } from '@/views/items-list/(hooks)';

export function useColumnContent(spaceId?: string) {
    // Use hooks to get root content
    const rootSpaces = useSpaces({ where: { parentSpaceId: null } });
    const freeItems = useItems({ where: { spaceId: null } });

    // Calculate content based on spaceId
    const columnContent = (() => {
        if (spaceId === undefined) {
            // Root level: spaces without parent + free items
            return [...rootSpaces.filteredSpaces, ...freeItems.filteredItems];
        }

        // Specific space: child spaces + items in space
        const childSpaces = rootSpaces.allSpaces.filter(space => space.parentSpaceId === spaceId);
        const spaceItems = freeItems.allItems.filter(item => item.spaceId === spaceId);
        return [...childSpaces, ...spaceItems];
    })();

    return columnContent;
}