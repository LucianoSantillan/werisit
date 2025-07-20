import { useTranslation } from 'next-i18next';
import { ChangeEvent } from 'react';

import { useParsedSearchParams } from '@/presentation/navigation/useParsedSearchParams';
import { useNavigationService } from '@/presentation/navigation/NavigationService';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';

import { useGetItems } from '../../presentation/hooks/items/query/useGetItemsPaginated';

export function useItemsViewModel() {
    const { t } = useTranslation();
    const { boxId, page } = useParsedSearchParams();
    const { data: pagination } = useGetItems(page);
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    const {
        goToEditItem,
        goToHomeWithParams
    } = useNavigationService();

    const handleNavigateToItemEditionPage = (itemId: string) => {
        goToEditItem(itemId);
    };

    const handleShowDeleteItemConfirmation = (itemId: string) => {
        openModal('confirmDelete', { itemId, close: closeModal });
    };

    const handleChangePaginationPage = (event: ChangeEvent<unknown>, value: number) => {
        goToHomeWithParams({ boxId, page: value });
    };

    const showPagination = () => {
        return !!(pagination?.data.length && pagination?.data.length > 0);
    };


    return {
        ui: {
            title: t('home_title'),
        },
        state: {
            showPagination,
            pagination: {
                ...pagination,
                page,
            }
        },
        actions: {
            handleNavigateToItemEditionPage,
            handleShowDeleteItemConfirmation,
            handleChangePaginationPage,
            handleOpenCreateItemForm: () => openModal('createItem'),
        }
    };
}