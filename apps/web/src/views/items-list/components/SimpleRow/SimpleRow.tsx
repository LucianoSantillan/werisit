import { ActionAreaCard, Typography } from '@fordevreason/ui';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { FC } from 'react';

import { RowContent, isSpace, isItem } from '@/views/items-list/types';

import { useNavigationService } from '@/shared/lib/navigation/NavigationService';

interface SimpleRowProps {
    content: RowContent;
    navigateTo: (spaceId?: string) => void;
}

const SimpleRow: FC<SimpleRowProps> = ({
    content,
    navigateTo
}) => {
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);
    const { goToEditItem } = useNavigationService();
    const handleClick = () => {
        console.log('SimpleRow click - content:', content);
        console.log('SimpleRow click - isSpace:', isSpace(content));
        console.log('SimpleRow click - isItem:', isItem(content));

        if (isSpace(content)) {
            console.log('Detected as SPACE, navigating to space');
            navigateTo(content.id);
        } else if (isItem(content)) {
            console.log('Detected as ITEM, navigating to item edit');
            goToEditItem(content.id.toString());
        } else {
            console.log('Could not detect type - neither space nor item!');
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

    const getDisplayName = () => {
        if (isSpace(content)) {
            return `📦 ${content.name} (Space)`;
        } else if (isItem(content)) {
            return `📄 ${content.name} (Item)`;
        }
        return `❓ Unknown`;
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