import { useMemo } from 'react';

import { Space } from '@/entities/space';

import { useReplicache } from '@/shared/lib/replicache';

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
    const { spaces: replicacheSpaces } = useReplicache();

    // Convert Replicache spaces to entity spaces (both use string IDs now)
    const allSpaces: Space[] = useMemo(() => {
        return replicacheSpaces.map(space => ({
            id: space.id,
            name: space.name,
            parentSpaceId: space.parentSpaceId || undefined
        }));
    }, [replicacheSpaces]);

    const filteredSpaces = useMemo(() => {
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
    }, [allSpaces, where]);

    return {
        filteredSpaces,
        allSpaces
    };
};