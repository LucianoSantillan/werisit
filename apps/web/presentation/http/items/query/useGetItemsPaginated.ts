import { useQuery } from '@tanstack/react-query';

import { getItemsPaginated } from '@/infrastructure/http/browser/items/getItems';

export function useGetItems(pageNumber = 1) {
    return useQuery({
        queryKey: ['items', pageNumber],
        queryFn: () => getItemsPaginated({
            page: pageNumber,
        }),
    });
}