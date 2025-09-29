import { useSubscribe } from 'replicache-react';

import { Item } from '@/entities/item';

import { useReplicache } from '@/shared/lib/replicache';
import type { Item as ReplicacheItem } from '@/shared/lib/replicache';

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
    const { replicache } = useReplicache();

    // Use useSubscribe to reactively get items from Replicache
    const replicacheItems = useSubscribe(
        replicache,
        async (tx) => {
            const entries = await tx.scan({ prefix: 'item/' }).values().toArray();
            return entries as ReplicacheItem[];
        },
        {
            default: [],
            dependencies: []
        }
    );

    // Convert Replicache items to entity items
    const allItems: Item[] =
        replicacheItems.map((item: ReplicacheItem) => ({
            id: item.id,
            name: item.name,
            spaceId: undefined, // Items don't have spaceId in current schema
            image: item.image // Pass through image if it exists
        }));

    const filteredItems = () => {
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
    };

    return {
        filteredItems: filteredItems(),
        allItems
    };
};