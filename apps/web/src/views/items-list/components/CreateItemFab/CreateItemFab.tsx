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
        <FloatingActionButton
            onClick={handleOpenCreateItemForm}
            icon="add"
            position={{ bottom: 16, right: 16 }}
            data-testid="create-item-fab"
        />
    );
};

export default CreateItemFab;