import { useMutation, useQuery } from "@tanstack/react-query";

import { editItem as editItemInfra } from "@/infrastructure/http/browser/items/editItem";
import { getItemById } from "@/infrastructure/http/browser/items/getItemById";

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