import { useQuery } from "@tanstack/react-query";

import { getItemByIdApiRoute } from "@/infrastructure/items/api/getItemById";

export function useGetItemById(itemId: string) {
    const query = useQuery({
        queryKey: ['item', itemId ?? ""] ,
        queryFn: () => getItemByIdApiRoute({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
