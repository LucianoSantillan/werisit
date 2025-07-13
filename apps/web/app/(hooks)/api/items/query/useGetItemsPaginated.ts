import { useQuery } from '@tanstack/react-query';

import { getItemsPaginated } from '@/infrastructure/api/items/getItems';

export function useGetItems(pageNumber = 1) {
    return useQuery({
        queryKey: ['items', pageNumber],
        queryFn: () => getItemsPaginated({
            page: pageNumber,
        }),
    });
}