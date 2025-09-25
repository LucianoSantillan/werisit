import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { useTranslation } from 'next-i18next';

import { useNavigationService } from '@/shared/lib/navigation/NavigationService';

import { useReplicache } from '@/shared/lib/replicache';



export function useItemsViewModel() {
    const { t } = useTranslation();
    const { items, isReady } = useReplicache();
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    const { goToEditItem } = useNavigationService();

    const handleNavigateToItemEditionPage = (itemId: string) => {
        goToEditItem(itemId);
    };

    const handleShowDeleteItemConfirmation = (itemId: string) => {
        openModal('confirmDelete', { itemId, close: closeModal });
    };

    return {
        ui: {
            title: t('home_title'),
        },
        state: {
            items,
            isReady,
        },
        actions: {
            handleNavigateToItemEditionPage,
            handleShowDeleteItemConfirmation,
            handleOpenCreateItemForm: () => openModal('createItem'),
        }
    };
}