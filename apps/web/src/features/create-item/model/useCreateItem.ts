import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

import { useReplicache } from '@/shared/lib/replicache';

import { useCreateItemMutation } from '../api/createItemApi';

import { useCreateItemForm } from './useCreateItemForm';

export const useCreateItem = () => {
    const { replicache, isReady } = useReplicache();
    const form = useCreateItemForm();

    const { t } = useTranslation();
    const { closeModal } = useModalStore();

    const { mutate: createItem, isPending } = useCreateItemMutation({
        onCreateSuccessfully: () => {
            showSuccessToast(t('success'));
            closeModal();
        },
        onCreateFailure: () => {
            showErrorToast("Error al momento de crear el item");
        },
    });

    const saveItem = async () => {
        if (!replicache) {
            console.error("Replicache not available");
            return;
        }

        const id = uuidv4();
        const values = form.getValues();
        console.log("Saving item with global Replicache...");

        try {
            // Prepare item data with image and quantity if available
            const itemData: { id: string; name: string; image?: { url: string }; quantity?: number } = {
                id,
                name: values.name,
                quantity: values.quantity || 1
            };

            if (values.imageUrl) {
                itemData.image = {
                    url: values.imageUrl
                };
            }

            await replicache.mutate.upsertItem(itemData);
            showSuccessToast(t('success'));
            closeModal();
        } catch (e) {
            console.log("Error in upsertItem:", e);
            showErrorToast("Error al momento de crear el item");
        }
    };

    return {
        ...form,
        isPending,
        saveItem,
        isReady,
    };
};