import { Typography } from '@fordevreason/ui';
import { FC } from 'react';

import { useNavigationService } from '@/shared/lib/navigation/NavigationService';

import { useSpaces, useItems } from '../../(hooks)';
import { RowContent } from '../../types';
import { SimpleRow } from '../SimpleRow';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';

interface Column {
    id: string;
    title: string;
    spaceId?: number;
}

interface ColumnViewProps {
    columns: Column[];
    navigateTo: (spaceId?: number) => void;
}

const ColumnView: FC<ColumnViewProps> = ({ columns, navigateTo }) => {
    // Use hooks to get root content
    const rootSpaces = useSpaces({ where: { parentSpaceId: null } });
    const freeItems = useItems({ where: { spaceId: null } });
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);
    const { goToEditItem } = useNavigationService();
    
console.log('Root spaces:', rootSpaces);
console.log('Free items:', freeItems);
    // Calculate content on-demand based on column navigation state
    const getColumnContent = (column: Column): RowContent[] => {
        const getContentForSpace = (spaceId: number): RowContent[] => {
            const childSpaces = rootSpaces.allSpaces.filter(space => space.parentSpaceId === spaceId);
            const spaceItems = freeItems.allItems.filter(item => item.spaceId === spaceId);
            return [...childSpaces, ...spaceItems];
        };

        if (column.spaceId === undefined) {
            return [...rootSpaces.filteredSpaces, ...freeItems.filteredItems]; // Root level: spaces without parent + free items
        }
        return getContentForSpace(column.spaceId); // Specific space: child spaces + items in space
    };

    const handleNavigateToItemEditionPage = (itemId: string) => {
        goToEditItem(itemId);
    };

    const handleRowClick = (id: number, type: 'space' | 'item', columnId: string) => {
        if (type === 'space') {
            navigateTo(id);
        } else {
            console.log('Item clicked:', id, '- Will navigate to item edit');
            handleNavigateToItemEditionPage(id.toString());
        }
    };

    const handleRowDelete = (id: number, type: 'space' | 'item') => {
        if (type === 'space') {
            console.log('Space delete:', id);
            // Future: Handle space deletion
        } else {
            openModal('confirmDelete', { itemId: id.toString(), close: closeModal });
        }
    };

    // Show only the last column (current level)
    const currentColumn = columns[columns.length - 1];
    console.log('olumn:', columns);

    if (!currentColumn) {
        return null;
    }

    // Calculate content on-demand
    const columnContent = getColumnContent(currentColumn);

    return (
        <div
            id="column-view-container"
            style={{
                backgroundColor: 'white',
                height: '70vh',
                overflow: 'hidden'
            }}
        >
            <div
                id={`column-content-${currentColumn.id}`}
                style={{
                    width: '100%',
                    backgroundColor: 'white',
                    padding: '16px',
                    overflowY: 'auto',
                    height: '100%'
                }}
            >
                <Typography
                    id={`column-title-${currentColumn.id}`}
                    variant="h6"
                    style={{ marginBottom: '16px', textAlign: 'center' }}
                >
                    {currentColumn.title}
                </Typography>

                <div
                    id={`column-rows-${currentColumn.id}`}
                    style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}
                >
                    {columnContent.length > 0 ? (
                        columnContent.map(content => (
                            <SimpleRow
                                key={content.id}
                                content={content}
                                onClick={(id, type) => handleRowClick(id, type, currentColumn.id)}
                                onDelete={handleRowDelete}
                            />
                        ))
                    ) : (
                        <Typography
                            id={`empty-space-message-${currentColumn.id}`}
                            variant="body2"
                            style={{
                                fontStyle: 'italic',
                                color: '#666',
                                textAlign: 'center',
                                padding: '20px'
                            }}
                        >
                            Empty space
                        </Typography>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ColumnView;