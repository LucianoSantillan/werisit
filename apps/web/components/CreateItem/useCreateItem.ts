import { useTranslation } from 'react-i18next';

import { useSpacesQuery } from '@/apps/web/hooks/api/useBoxesQuery';
import useCreateItemMutation from '@/apps/web/hooks/api/useCreateItemMutation';
import { showSuccessToast, showErrorToast } from '@/apps/web/utils/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';

import useCreateItemForm from './useCreateItemForm';

const useCreateItem = () => {
    const form = useCreateItemForm();
    const { t } = useTranslation();
    const { spaces: boxes } = useSpacesQuery({ pageNumber: undefined, filterText: undefined });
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
                images: values.images.map(image => image.file),
                spaceId: values.spaceId ?? 0, // Default to 0 if no box is selected
                space: {
                    id: values.spaceId ?? 0,
                    name: boxes?.data.find((box: { id: number | undefined; }) => box.id === values.spaceId)?.name || '',
                },
                tags: values.tags,
                color: values.color,
            });
    }

    return {
        ...form,
        boxes,
        isPending,
        saveItem,
    };
};

export default useCreateItem;