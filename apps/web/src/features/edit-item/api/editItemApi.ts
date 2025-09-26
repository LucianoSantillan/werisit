import { useMutation, useQuery } from "@tanstack/react-query";

import { editItem as editItemInfra } from "@/entities/item/api/editItem";
import { getItemById } from "@/entities/item/api/getItemById";

interface EditItemParams {
    id: string;
    name: string;
}

interface UseEditItemMutationProps {
    onSuccess: () => void;
    onError: () => void;
}

export const useEditItemMutation = ({ onSuccess, onError }: UseEditItemMutationProps) => {
    return useMutation({
        mutationFn: (params: EditItemParams) => editItemInfra(params),
        onSuccess,
        onError,
    });
};

export const useGetItemByIdQuery = (itemId: string) => {
    return useQuery({
        queryKey: ['item', itemId],
        queryFn: () => getItemById({ id: itemId }),
        enabled: !!itemId,
    });
};