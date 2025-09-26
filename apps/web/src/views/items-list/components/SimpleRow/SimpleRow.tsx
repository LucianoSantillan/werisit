import { ActionAreaCard, Typography } from '@fordevreason/ui';
import { FC } from 'react';

import { RowContent, isSpace, isItem } from '../../types';

interface SimpleRowProps {
    content: RowContent;
    onClick: (id: number, type: 'space' | 'item') => void;
    onDelete: (id: number, type: 'space' | 'item') => void;
}

const SimpleRow: FC<SimpleRowProps> = ({
    content,
    onClick,
    onDelete
}) => {
    const handleClick = () => {
        console.log('SimpleRow click - content:', content);
        console.log('SimpleRow click - isSpace:', isSpace(content));
        console.log('SimpleRow click - isItem:', isItem(content));

        if (isSpace(content)) {
            console.log('Detected as SPACE, calling onClick with space');
            onClick(content.id, 'space');
        } else if (isItem(content)) {
            console.log('Detected as ITEM, calling onClick with item');
            onClick(content.id, 'item');
        } else {
            console.log('Could not detect type - neither space nor item!');
        }
    };

    const handleDelete = () => {
        if (isSpace(content)) {
            onDelete(content.id, 'space');
        } else if (isItem(content)) {
            onDelete(content.id, 'item');
        }
    };

    const getDisplayName = () => {
        if (isSpace(content)) {
            return `📦 ${content.name} (Space)`;
        } else if (isItem(content)) {
            return `📄 ${content.name} (Item)`;
        } else {
            return `❓ ${(content as any).name} (Unknown)`;
        }
    };

    return (
        <div
            id={`row-container-${content.id}`}
            style={{ margin: '8px 0', width: '100%' }}
        >
            <div
                id={`row-wrapper-${content.id}`}
                style={{ width: '100%' }}
            >
                <ActionAreaCard
                    onDelete={handleDelete}
                    onClick={handleClick}
                    src={""}
                    renderCardContent={() => (
                        <Typography
                            id={`row-text-${content.id}`}
                            gutterBottom
                            variant="h6"
                            component="div"
                        >
                            {getDisplayName()}
                        </Typography>
                    )}
                />
            </div>
        </div>
    );
};

export default SimpleRow;