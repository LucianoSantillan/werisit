import { useMemo } from 'react';

import { Space } from '@/entities/space';

interface WhereClause {
    parentSpaceId?: number | null;
}

interface UseSpacesProps {
    where?: WhereClause;
}

interface UseSpacesReturn {
    filteredSpaces: Space[];
    allSpaces: Space[];
}

export const useSpaces = ({ where }: UseSpacesProps): UseSpacesReturn => {
    // Mock data - replace with actual API call or data source
    const allSpaces: Space[] = useMemo(() => [
        { id: 1, name: 'Kitchen Space', parentSpaceId: undefined },
        { id: 2, name: 'Office Space', parentSpaceId: undefined },
        { id: 3, name: 'Garage Space', parentSpaceId: undefined },
        { id: 11, name: 'Appliances Space', parentSpaceId: 1 },
        { id: 12, name: 'Utensils Space', parentSpaceId: 1 },
        { id: 21, name: 'Electronics Space', parentSpaceId: 2 },
    ], []);

    const filteredSpaces = useMemo(() => {
        if (!where) {
            return allSpaces;
        }

        return allSpaces.filter(space => {
            // If where.parentSpaceId is null/undefined, find spaces without parent
            if (where.parentSpaceId === null || where.parentSpaceId === undefined) {
                return !space.parentSpaceId;
            }

            // If where.parentSpaceId is a number, find spaces with that parent
            return space.parentSpaceId === where.parentSpaceId;
        });
    }, [allSpaces, where]);

    return {
        filteredSpaces,
        allSpaces
    };
};