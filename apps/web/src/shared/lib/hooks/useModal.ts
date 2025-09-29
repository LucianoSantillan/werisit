import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';

export const useModal = () => {
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    return {
        openModal,
        closeModal
    };
};
