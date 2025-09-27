import { useMemo } from 'react';

import { Space } from '@/entities/space';
import { Item } from '@/entities/item';

interface UseRootContentProps {
    spaces: Space[];
    items: Item[];
}

interface UseRootContentReturn {
    rootSpaces: Space[];
    freeItems: Item[];
    rootContent: (Space | Item)[];
}

export const useRootContent = ({ spaces, items }: UseRootContentProps): UseRootContentReturn => {
    const rootSpaces = useMemo(() => {
        return spaces.filter(space => !space.parentSpaceId);
    }, [spaces]);

    const freeItems = useMemo(() => {
        return items.filter(item => !item.spaceId);
    }, [items]);

    const rootContent = useMemo(() => {
        return [...rootSpaces, ...freeItems];
    }, [rootSpaces, freeItems]);

    return {
        rootSpaces,
        freeItems,
        rootContent
    };
};