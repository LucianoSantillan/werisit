import { FloatingActionButton } from '@fordevreason/ui';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { FC } from 'react';

const CreateItemFab: FC = () => {
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    const handleOpenCreateItemForm = () => {
        openModal('createItem');
    };

    return (
        <FloatingActionButton onClick={handleOpenCreateItemForm} />
    );
};

export default CreateItemFab;