import { useMemo } from 'react';

import { Space } from '@/entities/space';
import { Item } from '@/entities/item';

interface UseSpaceContentProps {
    spaceId: number;
    spaces: Space[];
    items: Item[];
}

interface UseSpaceContentReturn {
    childSpaces: Space[];
    spaceItems: Item[];
    spaceContent: (Space | Item)[];
}

export const useSpaceContent = ({ spaceId, spaces, items }: UseSpaceContentProps): UseSpaceContentReturn => {
    const childSpaces = useMemo(() => {
        return spaces.filter(space => space.parentSpaceId === spaceId);
    }, [spaces, spaceId]);

    const spaceItems = useMemo(() => {
        return items.filter(item => item.spaceId === spaceId);
    }, [items, spaceId]);

    const spaceContent = useMemo(() => {
        return [...childSpaces, ...spaceItems];
    }, [childSpaces, spaceItems]);

    return {
        childSpaces,
        spaceItems,
        spaceContent
    };
};