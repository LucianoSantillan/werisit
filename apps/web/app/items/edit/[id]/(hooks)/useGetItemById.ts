import { useQuery } from "@tanstack/react-query";

import { getItemById } from "@/infrastructure/http/browser/items/getItemById";

export function useGetItemById(itemId: string) {
    const query = useQuery({
        queryKey: ['item', itemId] ,
        queryFn: () => getItemById({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
