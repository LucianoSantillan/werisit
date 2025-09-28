import { useMemo } from 'react';

import { Item } from '@/entities/item';

interface WhereClause {
    spaceId?: string | null;
}

interface UseItemsProps {
    where?: WhereClause;
}

interface UseItemsReturn {
    filteredItems: Item[];
    allItems: Item[];
}

export const useItems = ({ where }: UseItemsProps): UseItemsReturn => {
    // Mock data - replace with actual API call or data source
    const allItems: Item[] = useMemo(() => [
        { id: '201', name: 'Free Book', spaceId: undefined },
        { id: '202', name: 'Free Laptop', spaceId: undefined },
        { id: '203', name: 'Free Phone', spaceId: undefined },
        { id: '301', name: 'Coffee Maker', spaceId: '1' },
        { id: '302', name: 'Microwave', spaceId: '1' },
        { id: '401', name: 'Desk Lamp', spaceId: '2' },
        { id: '402', name: 'Office Chair', spaceId: '2' },
        { id: '403', name: 'Printer', spaceId: '2' },
        { id: '501', name: 'Hammer', spaceId: '3' },
        { id: '502', name: 'Screwdriver Set', spaceId: '3' },
        { id: '601', name: 'Blender', spaceId: '11' },
        { id: '602', name: 'Toaster', spaceId: '11' },
        { id: '603', name: 'Food Processor', spaceId: '11' },
        { id: '701', name: 'Knife Set', spaceId: '12' },
        { id: '702', name: 'Cutting Board', spaceId: '12' },
        { id: '801', name: 'Monitor', spaceId: '21' },
        { id: '802', name: 'Keyboard', spaceId: '21' },
        { id: '803', name: 'Mouse', spaceId: '21' },
    ], []);

    const filteredItems = useMemo(() => {
        if (!where) {
            return allItems;
        }

        return allItems.filter(item => {
            // If where.spaceId is null/undefined, find items without assigned space
            if (where.spaceId === null || where.spaceId === undefined) {
                return !item.spaceId;
            }

            // If where.spaceId is a string, find items in that space
            return item.spaceId === where.spaceId;
        });
    }, [allItems, where]);

    return {
        filteredItems,
        allItems
    };
};