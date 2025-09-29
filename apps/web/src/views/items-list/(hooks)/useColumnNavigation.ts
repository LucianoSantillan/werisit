import { useState } from 'react';

import { useSpaces } from './useSpaces';

interface Column {
    id: string;
    title: string;
    spaceId?: string;
}

export function useColumnNavigation() {
    const [columns, setColumns] = useState<Column[]>([
        { id: 'root', title: 'Items & Spaces', spaceId: undefined }
    ]);

    const rootSpaces = useSpaces({ where: { parentSpaceId: null } });

    const navigateTo = (spaceId?: string) => {
        if (spaceId === undefined) {
            // Navigate to root
            setColumns([{ id: 'root', title: 'Items & Spaces', spaceId: undefined }]);
        } else {
            // Check if this spaceId corresponds to an existing column
            const existingColumnIndex = columns.findIndex(col => col.spaceId === spaceId);

            if (existingColumnIndex >= 0) {
                // This is a breadcrumb click - truncate to that column
                setColumns(columns.slice(0, existingColumnIndex + 1));
            } else {
                // This is a new space click - add it to the end
                const space = rootSpaces.allSpaces.find(s => s.id === spaceId);
                const spaceName = space?.name || `Space ${spaceId}`;
                setColumns([...columns, {
                    id: `space-${spaceId}`,
                    title: spaceName,
                    spaceId: spaceId
                }]);
            }
        }
    };


    // Calculate current column (last column in the array)
    const currentColumn = columns[columns.length - 1] || null;

    return {
        columns,
        currentColumn,
        navigateTo,
    };
}