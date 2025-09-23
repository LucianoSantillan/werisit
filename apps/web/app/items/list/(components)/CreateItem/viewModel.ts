import { useTranslation } from 'react-i18next';
import useCreateItemMutation from '@/app/items/list/(components)/CreateItem/api/useCreateItemMutation';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import useCreateItemForm from './hooks/useCreateItemForm';
import { useReplicache } from '@/contexts/ReplicacheProvider';
import { v4 as uuidv4 } from 'uuid';

const useCreateItem = () => {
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
        } catch (e) {
            console.log("Error in upsertItem:", e);
        }
    };

    return {
        ...form,
        isPending,
        saveItem,
        items,
        isReady,
    };
}

export default useCreateItem;