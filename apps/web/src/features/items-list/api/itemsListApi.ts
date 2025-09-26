import { useQuery } from '@tanstack/react-query';

import { getItems, GetItemsParams } from '@/entities/item';

export function useGetItems(pageNumber = 1) {
    return useQuery({
        queryKey: ['items', pageNumber],
        queryFn: () => getItems({
            page: pageNumber,
        }),
    });
}

export function useGetItemsPaginated(params: GetItemsParams) {
    return useQuery({
        queryKey: ['items', params.page, params.boxId, params.filterText],
        queryFn: () => getItems(params),
    });
}