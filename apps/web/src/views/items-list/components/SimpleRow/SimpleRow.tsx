import { ActionAreaCard, Typography } from '@fordevreason/ui';
import { Box } from '@mui/material';
import { FC } from 'react';

import { RowContent, isSpace, isItem } from '@/views/items-list/types';

import { useModal } from '@/shared/lib/hooks/useModal';
import { useNavigationService } from '@/shared/lib/navigation/NavigationService';

interface SimpleRowProps {
    content: RowContent;
    navigateTo: (spaceId?: string) => void;
}

const SimpleRow: FC<SimpleRowProps> = ({
    content,
    navigateTo
}) => {
    const { openModal, closeModal } = useModal();
    const { goToEditItem } = useNavigationService();
    const handleClick = () => {

        if (isSpace(content)) {
            navigateTo(content.id);
        } else if (isItem(content)) {
            goToEditItem(content.id.toString());
        } else {
            console.error('Could not detect type - neither space nor item!');
        }
    };

    const handleDelete = () => {
        if (isSpace(content)) {
            console.log('Space delete:', content.id);
            // Future: Handle space deletion
        } else if (isItem(content)) {
            openModal('confirmDelete', { itemId: content.id.toString(), close: closeModal });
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
                        <Box display="flex" alignItems="flex-start" gap={2}>
                            {isItem(content) && content.image?.url && (
                                <Box
                                    component="img"
                                    src={content.image.url}
                                    alt={content.name}
                                    sx={{
                                        width: 64,
                                        height: 64,
                                        borderRadius: '8px',
                                        objectFit: 'cover',
                                        flexShrink: 0
                                    }}
                                />
                            )}
                            <Box display="flex" flexDirection="column" gap={0.5} flex={1}>
                                <Typography
                                    id={`row-text-${content.id}`}
                                    variant="h6"
                                    component="div"
                                >
                                    {isSpace(content)
                                        ? `📦 ${content.name} (Space)`
                                        : isItem(content)
                                            ? `📄 ${content.name} (Item)`
                                            : `❓ Unknown`}
                                </Typography>
                                {isItem(content) && content.description && (
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            display: '-webkit-box',
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: 'vertical'
                                        }}
                                    >
                                        {content.description}
                                    </Typography>
                                )}
                            </Box>
                        </Box>
                    )}
                />
            </div>
        </div>
    );
};

export default SimpleRow;