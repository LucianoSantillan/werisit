import { useQuery } from "@tanstack/react-query";

import { getItemById } from "@/entities/item/api/getItemById";

export function useGetItemById(itemId: string) {
    const query = useQuery({
        queryKey: ['item', itemId] ,
        queryFn: () => getItemById({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
