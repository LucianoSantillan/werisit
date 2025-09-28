import { useState } from 'react';

import { useSpaces } from './useSpaces';

interface Column {
    id: string;
    title: string;
    spaceId?: number;
}

// Column Factory - encapsulates column creation logic
class ColumnFactory {
    static createRootColumn(): Column {
        return {
            id: 'root',
            title: 'Items & Spaces',
            spaceId: undefined
        };
    }

    static createSpaceColumn(spaceId: number, allSpaces: any[]): Column {
        const findSpaceNameFromData = (spaceId: number): string => {
            const space = allSpaces.find(space => space.id === spaceId);
            return space?.name || `Space ${spaceId}`;
        };

        const spaceName = findSpaceNameFromData(spaceId);

        return {
            id: `space-${spaceId}`,
            title: spaceName,
            spaceId: spaceId
        };
    }
}

export function useColumnNavigation() {
    const [columns, setColumns] = useState<Column[]>([
        ColumnFactory.createRootColumn()
    ]);

    const rootSpaces = useSpaces({ where: { parentSpaceId: null } });

    const navigateTo = (spaceId?: number) => {
        if (spaceId === undefined) {
            // Navigate to root
            setColumns([ColumnFactory.createRootColumn()]);
        } else {
            // Check if this spaceId corresponds to an existing column
            const existingColumnIndex = columns.findIndex(col => col.spaceId === spaceId);

            if (existingColumnIndex >= 0) {
                // This is a breadcrumb click - truncate to that column
                setColumns(columns.slice(0, existingColumnIndex + 1));
            } else {
                // This is a new space click - add it to the end
                const newColumn = ColumnFactory.createSpaceColumn(spaceId, rootSpaces.allSpaces);
                setColumns([...columns, newColumn]);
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