import { useMemo } from 'react';

import { Space } from '@/entities/space';

interface WhereClause {
    parentSpaceId?: number | null;
}

interface UseSpacesProps {
    spaces: Space[];
    where?: WhereClause;
}

interface UseSpacesReturn {
    filteredSpaces: Space[];
}

export const useSpaces = ({ spaces, where }: UseSpacesProps): UseSpacesReturn => {
    const filteredSpaces = useMemo(() => {
        if (!where) {
            return spaces;
        }

        return spaces.filter(space => {
            // If where.parentSpaceId is null/undefined, find spaces without parent
            if (where.parentSpaceId === null || where.parentSpaceId === undefined) {
                return !space.parentSpaceId;
            }

            // If where.parentSpaceId is a number, find spaces with that parent
            return space.parentSpaceId === where.parentSpaceId;
        });
    }, [spaces, where]);

    return {
        filteredSpaces
    };
};