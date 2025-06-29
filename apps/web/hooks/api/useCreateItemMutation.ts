import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createItem } from '@/infrastructure/items/api/createItem';
import { CreateItemDTO } from 'application/dtos/CreateItemDTO';

// Import react-toastify

interface UseCreateItemMutationProps {
    onCreateSuccessfully: () => void;
    onCreateFailure: () => void;
}

const useCreateItemMutation = ({ onCreateSuccessfully, onCreateFailure }: UseCreateItemMutationProps) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (newItem: CreateItemDTO) => createItem(newItem),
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