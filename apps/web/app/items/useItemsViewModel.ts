import { AxiosResponse } from 'axios';
import { useTranslation } from 'next-i18next';
import { ChangeEvent, useCallback, useEffect, useState } from 'react';

import { useSpacesQuery } from '@/apps/web/hooks/api/useBoxesQuery';
import { useParsedSearchParams } from '@/apps/web/hooks/useParsedSearchParams';
import { useQuery as queryDeprecated } from '@/apps/web/hooks/useQuery';
import { deleteItemApiRoute } from '@/apps/web/routeHandlers/deleteItem';
import { useNavigationService } from '@/apps/web/services/NavigationService';
import { showSuccessToast, showErrorToast } from '@/apps/web/utils/toastUtils';
import { useModalStore } from 'stores/modalStore';


import { useItemsQuery } from './useItemsQuery';
import { useThumbnailsQuery } from './useThumbnailsQuery';

export function useItemsViewModel() {
    const { t } = useTranslation();
    const { boxId, page, filterText, rawParams } = useParsedSearchParams();
    const [deleteItemId] = useState<number>();
    const pageNumber = parseInt(page);

    const [searchText, setSearchText] = useState(filterText || '');

    const { data: pagination, error: errorQuery, isLoading = true, refetch: refetchItems } = useItemsQuery(boxId, pageNumber, filterText);

    const itemsIds = pagination?.data.map(item => item.id) || [];

    const { data: thumbnails } = useThumbnailsQuery(itemsIds);

    const { spaces: boxes } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });

    useEffect(() => {
        setSearchText(filterText || '');
    }, [filterText]);

    const {
        recall: recallDeleteItem,
    } = queryDeprecated<AxiosResponse, { id: string }>(
        useCallback(() => deleteItemApiRoute({ id: deleteItemId || 0 }), [deleteItemId]), false
    );

    const {
        goToEditItem,
        goToHomeWithParams,
        goToHomeWithBox,
        goToHomeWithoutBox
    } = useNavigationService();

    const onEditItem = (itemId: number) => {
        goToEditItem(itemId);
    };

    const openModal = useModalStore((s) => s.openModal);

    const onOpenAskBeforeDelete = () => {
        openModal('confirmDelete', {
            title: t('confirm_delete_item'),
            onConfirm: async () => {
                const res = await recallDeleteItem();
                if (res) {
                    showSuccessToast(t('item_deleted_successfully'));
                    refetchItems();
                } else {
                    showErrorToast(t('error_occurred'));
                }
            },
            onCancel: () => null,
        });
    };

    const handlePageChange = (event: ChangeEvent<unknown>, value: number) => {
        goToHomeWithParams({ boxId, page: value, filterText: searchText });
    };

    const onDeleteItem = async () => {
        const res = await recallDeleteItem();
        if (res) {
            showSuccessToast(t('item_deleted_successfully'));
            refetchItems();
        } else {
            showErrorToast(t('error_occurred'));
        }
    };

    const onSpaceClick = (spaceId: number) => {
        goToHomeWithBox(spaceId, page, searchText);
    };

    const onSearchClick = () => {
        goToHomeWithParams({ boxId, page, filterText: searchText });
    };

    const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
        setSearchText(event.target.value);
    };

    const onClearSpaces = () => {
        const params = new URLSearchParams(rawParams?.toString());
        goToHomeWithoutBox(params);
    };

    const showPagination = () => {
        return !!(pagination?.data.length && pagination?.data.length > 0);
    };

    const searchBtnDisabled = searchText === (filterText ? filterText : "");
    const searchFiltersInUse = !!searchText || !!boxId;

    return {
        t,
        data: pagination,
        errorQuery,
        isLoading,
        recall: refetchItems,
        thumbnails,
        boxes,
        boxId,
        page,
        searchText,
        setSearchText,
        onEditItem,
        openCreateItem: () => openModal('createItem'),
        onRetry: refetchItems,
        handlePageChange,
        onOpenAskBeforeDelete,
        onDeleteItem,
        onSpaceClick,
        onSearchClick,
        handleTextChange,
        onClearSpaces,
        showPagination,
        searchBtnDisabled,
        searchFiltersInUse,
        deleteItemId,
    };
}