import { AxiosResponse } from 'axios';
import { useTranslation } from 'next-i18next';
import { ChangeEvent, useEffect, useState } from 'react';

import { useParsedSearchParams } from '@/apps/web/hooks/useParsedSearchParams';
import { useNavigationService } from '@/apps/web/services/NavigationService';
import { useModalStore } from 'stores/modalStore';
import { useItemsQuery } from './useItemsQuery';

export function useItemsViewModel() {
    const { t } = useTranslation();
    const { boxId, page, filterText } = useParsedSearchParams();
    const { data: pagination, refetch: refetchItems } = useItemsQuery(boxId, parseInt(page), filterText);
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
        handlePageChange: handleChangePaginationPage,
        showPagination,
        onRequestDeleteItem: handleShowDeleteItemConfirmation,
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