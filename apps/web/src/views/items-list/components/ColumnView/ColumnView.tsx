import { Typography } from '@fordevreason/ui';
import { FC } from 'react';

import { SimpleRow } from '@/views/items-list/components';

import { useColumnContent } from './useColumnContent';

interface Column {
    id: string;
    title: string;
    spaceId?: string;
}

interface ColumnViewProps {
    currentColumn: Column | null;
    navigateTo: (spaceId?: string) => void;
}

const ColumnView: FC<ColumnViewProps> = ({ currentColumn, navigateTo }) => {
    const columnContent = useColumnContent(currentColumn?.spaceId);

    if (!currentColumn) {
        return null;
    }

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
                                navigateTo={navigateTo}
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