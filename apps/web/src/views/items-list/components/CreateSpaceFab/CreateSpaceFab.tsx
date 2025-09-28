import { FloatingActionButton } from '@fordevreason/ui';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { FC } from 'react';

const CreateSpaceFab: FC = () => {
    const openModal = useModalStore((s) => s.openModal);

    const handleOpenCreateSpaceForm = () => {
        openModal('createSpace');
    };

    return (
        <FloatingActionButton
            onClick={handleOpenCreateSpaceForm}
            icon="add"
            position={{ bottom: 16, right: 90 }}
            color="secondary"
        />
    );
};

export default CreateSpaceFab;