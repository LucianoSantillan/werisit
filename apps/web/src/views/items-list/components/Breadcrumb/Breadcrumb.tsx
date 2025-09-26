import { Typography } from '@fordevreason/ui';
import { FC } from 'react';

interface BreadcrumbProps {
    columns: Array<{ id: string; title: string }>;
    onColumnClick: (columnIndex: number) => void;
}

const Breadcrumb: FC<BreadcrumbProps> = ({ columns, onColumnClick }) => {
    return (
        <div
            id="breadcrumb-container"
            style={{
                marginBottom: '16px',
                padding: '8px 0',
                borderBottom: '1px solid #e0e0e0'
            }}
        >
            <div
                id="breadcrumb-items"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
                {columns.map((column, index) => (
                    <div
                        key={column.id}
                        id={`breadcrumb-item-${column.id}`}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <Typography
                            id={`breadcrumb-link-${column.id}`}
                            variant="body1"
                            style={{
                                cursor: index < columns.length - 1 ? 'pointer' : 'default',
                                color: index < columns.length - 1 ? '#1976d2' : '#333',
                                textDecoration: index < columns.length - 1 ? 'underline' : 'none'
                            }}
                            onClick={() => index < columns.length - 1 && onColumnClick(index)}
                        >
                            {column.title}
                        </Typography>
                        {index < columns.length - 1 && (
                            <Typography
                                id={`breadcrumb-separator-${index}`}
                                variant="body1"
                                style={{ color: '#666' }}
                            >
                                →
                            </Typography>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Breadcrumb;