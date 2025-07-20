import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createItem } from '@/infrastructure/http/browser/items/createItem';

interface UseCreateItemMutationProps {
    onCreateSuccessfully: () => void;
    onCreateFailure: () => void;
}

export interface CreateItemDTO {
    name: string;
}

const useCreateItemMutation = ({ onCreateSuccessfully, onCreateFailure }: UseCreateItemMutationProps) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (newItem: CreateItemDTO) => createItem({name: newItem.name}),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['items'] }); // Revalidate the 'items' query
            onCreateSuccessfully();
        },
        onError: () => {
            onCreateFailure();
        },
    });
};

export default useCreateItemMutation;