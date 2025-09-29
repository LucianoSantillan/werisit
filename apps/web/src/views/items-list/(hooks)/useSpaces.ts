import { useSubscribe } from 'replicache-react';

import { Space } from '@/entities/space';

import { useReplicache } from '@/shared/lib/replicache';
import type { Space as ReplicacheSpace } from '@/shared/lib/replicache';

interface WhereClause {
    parentSpaceId?: string | null;
}

interface UseSpacesProps {
    where?: WhereClause;
}

interface UseSpacesReturn {
    filteredSpaces: Space[];
    allSpaces: Space[];
}

export const useSpaces = ({ where }: UseSpacesProps): UseSpacesReturn => {
    const { replicache } = useReplicache();

    // Use useSubscribe to reactively get spaces from Replicache
    const replicacheSpaces = useSubscribe(
        replicache,
        async (tx) => {
            const spaces: ReplicacheSpace[] = [];
            const entries = await tx.scan({ prefix: 'space/' }).values().toArray();
            return entries as ReplicacheSpace[];
        },
        {
            default: [],
            dependencies: []
        }
    );

    // Convert Replicache spaces to entity spaces (both use string IDs now)
    const allSpaces: Space[] =
        replicacheSpaces.map((space: ReplicacheSpace) => ({
            id: space.id,
            name: space.name,
            parentSpaceId: space.parentSpaceId || undefined
        }));


    const filteredSpaces = () => {
        if (!where) {
            return allSpaces;
        }

        return allSpaces.filter(space => {
            // If where.parentSpaceId is null/undefined, find spaces without parent
            if (where.parentSpaceId === null || where.parentSpaceId === undefined) {
                return !space.parentSpaceId;
            }

            // If where.parentSpaceId is a string, find spaces with that parent
            return space.parentSpaceId === where.parentSpaceId;
        });
    }

    return {
        filteredSpaces: filteredSpaces(),
        allSpaces
    };
};