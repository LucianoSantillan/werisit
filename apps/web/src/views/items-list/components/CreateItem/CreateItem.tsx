import { TextField } from '@fordevreason/ui';
import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { InputLabel, Box } from '@mui/material';
import { FC } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

import { CreateItemForm } from '@/features/create-item/model/types';
import { useReplicache } from '@/shared/lib/replicache';
import { CameraCapture } from '@/features/create-item/components/CameraCapture';

export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const empty: CreateItemForm = {
    name: '',
    description: '',
    imageUrl: '',
};

const CreateItem: FC = () => {
    const { replicache } = useReplicache();
    const { t } = useTranslation();
    const { closeModal } = useModalStore();

    const { control, setValue, getValues } = useForm({
        defaultValues: empty,
    });

    const handleImageCaptured = (imageUrl: string) => {
        setValue('imageUrl', imageUrl);
    };

    const handleImageCleared = () => {
        setValue('imageUrl', '');
    };

    // Save function
    const saveItem = async () => {
        if (!replicache) {
            console.error("Replicache not available");
            return;
        }

        const id = uuidv4();
        const values = getValues();
        console.log("Saving item with global Replicache...");

        try {
            const itemData: { id: string; name: string; description?: string; image?: { url: string } } = {
                id,
                name: values.name
            };

            if (values.description) {
                itemData.description = values.description;
            }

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

    return (
        <Box data-testid={CREATE_ITEM_DATA_TEST_ID}>
            <InputLabel>Name</InputLabel>
            <Controller
                name="name"
                control={control}
                render={({ field }) => (
                    <TextField
                        {...field}
                        id="outlined-basic"
                        variant="outlined"
                        autoComplete="off"
                    />
                )}
            />

            <Box mt={2}>
                <InputLabel>Description</InputLabel>
                <Controller
                    name="description"
                    control={control}
                    render={({ field }) => (
                        <TextField
                            {...field}
                            id="outlined-description"
                            variant="outlined"
                            autoComplete="off"
                            multiline
                            rows={3}
                        />
                    )}
                />
            </Box>

            <InputLabel>Photo</InputLabel>
            <CameraCapture
                onImageCaptured={handleImageCaptured}
                onImageCleared={handleImageCleared}
            />

            <Box mt={2}>
                <SaveButton
                    onClick={saveItem}
                    disabled={false}
                    loading={false} />
            </Box>
        </Box>
    );
};

export default CreateItem;