import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

import { useReplicache } from '@/shared/lib/replicache';

import { useCreateItemMutation } from '../api/createItemApi';

import { useCreateItemForm } from './useCreateItemForm';

export const useCreateItem = () => {
    const { replicache, items, isReady } = useReplicache();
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
            await replicache.mutate.upsertItem({ id, name: values.name });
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
        items,
        isReady,
    };
};