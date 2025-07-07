import { useQuery } from "@tanstack/react-query";

import { getItemByIdApiRoute } from "@/apps/web/routeHandlers/getItemById";

export function useItemById(itemId: string) {
    const query = useQuery({
        queryKey: ['item', itemId ?? ""] ,
        queryFn: () => getItemByIdApiRoute({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
