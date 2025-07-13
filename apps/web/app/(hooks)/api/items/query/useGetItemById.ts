import { useQuery } from "@tanstack/react-query";
import { getItemById as getItemById } from "@/infrastructure/items/api/getItemById";

export function useGetItemById(itemId: string) {
    const query = useQuery({
        queryKey: ['item', itemId] ,
        queryFn: () => getItemById({ id: itemId }),
        enabled: !!itemId,
    });
    return { ...query, itemId };
}
