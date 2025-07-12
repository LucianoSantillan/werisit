import { useQuery } from '@tanstack/react-query';

import { getItemsPaginated } from '@/infrastructure/items/api/getItemsPaginated';

export function useItemsQuery(boxId?: string, pageNumber?: number, filterText?: string) {
    return useQuery({
        queryKey: ['items', boxId, pageNumber, filterText],
        queryFn: () => getItemsPaginated({
            boxId: boxId,
            page: pageNumber,
            filterText: filterText
        }),
    });
}