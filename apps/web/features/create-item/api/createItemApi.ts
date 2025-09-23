import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreateItemDTO } from '../model/types';
import { createItem } from '@/infrastructure/http/browser/items/createItem';

interface UseCreateItemMutationProps {
    onCreateSuccessfully: () => void;
    onCreateFailure: () => void;
}

export const useCreateItemMutation = ({
    onCreateSuccessfully,
    onCreateFailure
}: UseCreateItemMutationProps) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (newItem: CreateItemDTO) => createItem({ name: newItem.name }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['items'] });
            onCreateSuccessfully();
        },
        onError: () => {
            onCreateFailure();
        },
    });
};