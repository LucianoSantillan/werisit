import { useMemo } from 'react';

import { Item } from '@/entities/item';

interface WhereClause {
    spaceId?: number | null;
}

interface UseItemsProps {
    items: Item[];
    where?: WhereClause;
}

interface UseItemsReturn {
    filteredItems: Item[];
}

export const useItems = ({ items, where }: UseItemsProps): UseItemsReturn => {
    const filteredItems = useMemo(() => {
        if (!where) {
            return items;
        }

        return items.filter(item => {
            // If where.spaceId is null/undefined, find items without assigned space
            if (where.spaceId === null || where.spaceId === undefined) {
                return !item.spaceId;
            }

            // If where.spaceId is a number, find items in that space
            return item.spaceId === where.spaceId;
        });
    }, [items, where]);

    return {
        filteredItems
    };
};