import { useForm } from 'react-hook-form';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

import { useReplicache } from '@/shared/lib/replicache';

interface CreateSpaceForm {
    name: string;
}

export const useCreateSpace = () => {
    const { replicache, spaces, isReady } = useReplicache();
    const { t } = useTranslation();
    const { closeModal } = useModalStore();

    const { control, getValues, reset } = useForm<CreateSpaceForm>({
        defaultValues: {
            name: '',
        },
    });

    const saveSpace = async () => {
        if (!replicache) {
            console.error("Replicache not available");
            return;
        }

        const id = uuidv4();
        const values = getValues();

        if (!values.name.trim()) {
            showErrorToast("Space name is required");
            return;
        }

        console.log("Saving space with Replicache...");

        try {
            await replicache.mutate.upsertSpace({
                id,
                name: values.name.trim(),
                parentSpaceId: null
            });
            showSuccessToast(t('success'));
            reset();
            closeModal();
        } catch (e) {
            console.log("Error in upsertSpace:", e);
            showErrorToast("Error creating space");
        }
    };

    return {
        control,
        saveSpace,
        spaces,
        isReady,
        isPending: false,
    };
};