import { TextField } from '@fordevreason/ui';
import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';
import { showSuccessToast, showErrorToast } from '@fordevreason/ui/components/feedback/toastUtils';
import { useModalStore } from '@fordevreason/ui/components/overlay/ModalRenderer/modalStore';
import { InputLabel, Box, Button, IconButton } from '@mui/material';
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import CameraAlt from '@mui/icons-material/CameraAlt';
import Close from '@mui/icons-material/Close';
import { FC, useState, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { v4 as uuidv4 } from 'uuid';

import { useCreateItemMutation } from '@/features/create-item/api/createItemApi';
import { CreateItemForm } from '@/features/create-item/model/types';
import { useReplicache } from '@/shared/lib/replicache';
import { useCamera } from '@/features/create-item/hooks/useCamera';

export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const empty: CreateItemForm = {
    name: '',
    imageUrl: '',
};

const CreateItem: FC = () => {
    const { replicache, isReady } = useReplicache();
    const { t } = useTranslation();
    const { closeModal } = useModalStore();

    // Form state
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { control, setValue, getValues } = useForm({
        defaultValues: empty,
    });

    const { mutate: createItem, isPending } = useCreateItemMutation({
        onCreateSuccessfully: () => {
            showSuccessToast(t('success'));
            closeModal();
        },
        onCreateFailure: () => {
            showErrorToast("Error al momento de crear el item");
        },
    });

    // Camera functionality
    const camera = useCamera();

    const handleCapturePhoto = () => {
        const imageData = camera.capturePhoto();
        if (imageData) {
            setValue('imageUrl', imageData);
        }
    };

    const handleClearImage = () => {
        camera.clearImage();
        setValue('imageUrl', '');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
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
            const itemData: { id: string; name: string; image?: { url: string } } = {
                id,
                name: values.name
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
                <InputLabel>Photo</InputLabel>

                {!camera.isCameraOpen && !camera.imagePreview && (
                    <Button
                        variant="outlined"
                        onClick={camera.openCamera}
                        startIcon={<PhotoCamera />}
                    >
                        Take Photo
                    </Button>
                )}

                {camera.isCameraOpen && (
                    <Box>
                        <video
                            ref={camera.videoRef}
                            autoPlay
                            playsInline
                            style={{
                                width: '100%',
                                maxWidth: '400px',
                                borderRadius: '8px',
                                border: '1px solid #ddd'
                            }}
                        />
                        <Box mt={2} display="flex" gap={2}>
                            <Button
                                variant="contained"
                                onClick={handleCapturePhoto}
                                startIcon={<CameraAlt />}
                            >
                                Capture
                            </Button>
                            <Button
                                variant="outlined"
                                onClick={camera.closeCamera}
                            >
                                Cancel
                            </Button>
                        </Box>
                    </Box>
                )}

                {camera.imagePreview && !camera.isCameraOpen && (
                    <Box mt={2}>
                        <Box position="relative" display="inline-block">
                            <img
                                src={camera.imagePreview}
                                alt="Preview"
                                style={{
                                    width: '300px',
                                    maxWidth: '100%',
                                    borderRadius: '8px',
                                    border: '1px solid #ddd'
                                }}
                            />
                            <IconButton
                                onClick={handleClearImage}
                                size="small"
                                sx={{
                                    position: 'absolute',
                                    top: 8,
                                    right: 8,
                                    backgroundColor: 'white',
                                    '&:hover': { backgroundColor: 'grey.200' }
                                }}
                            >
                                <Close />
                            </IconButton>
                        </Box>
                        <Box mt={1}>
                            <Button
                                variant="outlined"
                                onClick={camera.openCamera}
                                size="small"
                            >
                                Retake Photo
                            </Button>
                        </Box>
                    </Box>
                )}
            </Box>

            <Box mt={2}>
                <SaveButton
                    onClick={saveItem}
                    disabled={false}
                    loading={isPending} />
            </Box>
        </Box>
    );
};

export default CreateItem;