import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useReplicache } from '@/shared/lib/replicache';

interface CreateSpaceForm {
    name: string;
}

export const useCreateSpace = () => {
    const { createSpace, spaces, isReady } = useReplicache();
    const { t } = useTranslation();
    const { closeModal } = useModalStore();

    const { control, getValues, reset } = useForm<CreateSpaceForm>({
        defaultValues: {
            name: '',
        },
    });

    const saveSpace = async () => {
        if (!isReady) {
            showErrorToast("System not ready, please wait");
            return;
        }

        if (!getValues().name.trim()) {
            showErrorToast("Space name is required");
            return;
        }

        try {
            await createSpace({
                name: getValues().name,
                parentSpaceId: null
            });
            showSuccessToast(t('success'));
            reset();
            closeModal();
        } catch (e) {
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