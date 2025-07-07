import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";

import { getItemByIdApiRoute } from "@/apps/web/routeHandlers/getItemById";

export function useItemById() {
    const params = useParams();
    const itemId = (params?.id || '') as string;
    const query = useQuery({
        queryKey: ['item', itemId ?? ""],
        queryFn: () => getItemByIdApiRoute({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
