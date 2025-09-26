import { Typography } from '@fordevreason/ui';
import { FC } from 'react';

import { RowContent } from '../../types';
import { SimpleRow } from '../SimpleRow';

interface Column {
    id: string;
    title: string;
    content: RowContent[];
    parentSpaceId?: number;
}

interface ColumnViewProps {
    columns: Column[];
    onRowClick: (id: number, type: 'space' | 'item', columnId: string) => void;
    onRowDelete: (id: number, type: 'space' | 'item') => void;
}

const ColumnView: FC<ColumnViewProps> = ({
    columns,
    onRowClick,
    onRowDelete
}) => {
    // Show only the last column (current level)
    const currentColumn = columns[columns.length - 1];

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
                    {currentColumn.content.length > 0 ? (
                        currentColumn.content.map(content => (
                            <SimpleRow
                                key={content.id}
                                content={content}
                                onClick={(id, type) => onRowClick(id, type, currentColumn.id)}
                                onDelete={onRowDelete}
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