import { useTranslation } from 'react-i18next';
import useCreateItemMutation from '@/app/items/list/(components)/CreateItem/api/useCreateItemMutation';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import useCreateItemForm from './hooks/useCreateItemForm';

const useCreateItem = () => {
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


    const saveItem = () => {
        const values = form.getValues();  // Get current values from react-hook-form
        console.log('Saving item:', values);
        createItem({
                name: values.name,
            });
    }

    return {
        ...form,
        isPending,
        saveItem,
    };
};

export default useCreateItem;