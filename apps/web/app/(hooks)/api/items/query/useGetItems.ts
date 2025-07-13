import { useQuery } from '@tanstack/react-query';

import { getItemsPaginated } from '@/infrastructure/items/api/getItems';

export function useGetItems(pageNumber?: number) {
    console.log("getItemsPaginated called with page:", pageNumber);
    return useQuery({
        queryKey: ['items', pageNumber],
        queryFn: () => getItemsPaginated({
            page: pageNumber,
        }),
    });
}