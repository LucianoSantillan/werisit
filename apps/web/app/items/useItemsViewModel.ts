import { AxiosResponse } from 'axios';
import { useTranslation } from 'next-i18next';
import { ChangeEvent, useCallback, useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { useSpacesQuery } from '@/apps/web/hooks/api/useBoxesQuery';
import { useParsedSearchParams } from '@/apps/web/hooks/useParsedSearchParams';
import { useQuery } from '@/apps/web/hooks/useQuery';
import { deleteItemApiRoute } from '@/apps/web/routeHandlers/deleteItem';
import { useNavigationService } from '@/apps/web/services/NavigationService';
import { showSuccessToast, showErrorToast } from '@/apps/web/utils/toastUtils';
import { useModalStore } from 'stores/modalStore';
import { useItemsQuery } from './useItemsQuery';

export function useItemsViewModel() {
    const { t } = useTranslation();
    const { boxId, page, filterText } = useParsedSearchParams();
    const [deleteItemId] = useState<number>();
    const pageNumber = parseInt(page);

    const [searchText, setSearchText] = useState(filterText || '');

    const { data: pagination, refetch: refetchItems } = useItemsQuery(boxId, pageNumber, filterText);

    useEffect(() => {
        setSearchText(filterText || '');
    }, [filterText]);

    const deleteItemMutation = useMutation<AxiosResponse, Error, number>({
        mutationFn: (id) => deleteItemApiRoute({ id }),
    });

    const {
        goToEditItem,
        goToHomeWithParams    } = useNavigationService();

    const onEditItem = (itemId: number) => {
        goToEditItem(itemId);
    };

    const openModal = useModalStore((s) => s.openModal);
    const closeModal = useModalStore((s) => s.closeModal);

    const onRequestDeleteItem = (itemId: number) => {
        openModal('confirmDelete', { itemId, close: closeModal });
    };

    const handlePageChange = (event: ChangeEvent<unknown>, value: number) => {
        goToHomeWithParams({ boxId, page: value, filterText: searchText });
    };

    const showPagination = () => {
        return !!(pagination?.data.length && pagination?.data.length > 0);
    };


    return {
        t,
        data: pagination,
        recall: refetchItems,
        page,
        onEditItem,
        openCreateItem: () => openModal('createItem'),
        handlePageChange,
        showPagination,
        deleteItemId,
        onRequestDeleteItem,
        deleteItemMutation,
    };
}