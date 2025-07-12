import { useTranslation } from 'next-i18next';
import { ChangeEvent } from 'react';

import { useParsedSearchParams } from '@/app/(hooks)/useParsedSearchParams';
import { useNavigationService } from '@/infrastructure/navigation/NavigationService';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';

import { useItemsQuery } from '../(hooks)/api/useItemsQuery';

export function useItemsViewModel() {
    const { t } = useTranslation();
    const { boxId, page, filterText } = useParsedSearchParams();
    const { data: pagination } = useItemsQuery(boxId, page, filterText);
    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    const {
        goToEditItem,
        goToHomeWithParams
    } = useNavigationService();

    const handleNavigateToItemEditionPage = (itemId: number) => {
        goToEditItem(itemId);
    };

    const handleShowDeleteItemConfirmation = (itemId: number) => {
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