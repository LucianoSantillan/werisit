import { TextField } from '@fordevreason/ui';
import SaveButton from '@fordevreason/ui/components/ui/Buttons/SaveButton/SaveButton';
import { InputLabel, Box, Button, IconButton } from '@mui/material';
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import CameraAlt from '@mui/icons-material/CameraAlt';
import Close from '@mui/icons-material/Close';
import { FC } from 'react';

import { Controller } from 'react-hook-form';

import { useCreateItem } from '@/features/create-item';

export const CREATE_ITEM_DATA_TEST_ID = "CreateItem";

const CreateItem: FC = () => {
    const {
        isPending,
        control,
        saveItem,
        videoRef,
        imagePreview,
        isCameraOpen,
        openCamera,
        capturePhoto,
        closeCamera,
        clearImage
    } = useCreateItem();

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

                {!isCameraOpen && !imagePreview && (
                    <Button
                        variant="outlined"
                        onClick={openCamera}
                        startIcon={<PhotoCamera />}
                    >
                        Take Photo
                    </Button>
                )}

                {isCameraOpen && (
                    <Box>
                        <video
                            ref={videoRef}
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
                                onClick={capturePhoto}
                                startIcon={<CameraAlt />}
                            >
                                Capture
                            </Button>
                            <Button
                                variant="outlined"
                                onClick={closeCamera}
                            >
                                Cancel
                            </Button>
                        </Box>
                    </Box>
                )}

                {imagePreview && !isCameraOpen && (
                    <Box mt={2}>
                        <Box position="relative" display="inline-block">
                            <img
                                src={imagePreview}
                                alt="Preview"
                                style={{
                                    width: '300px',
                                    maxWidth: '100%',
                                    borderRadius: '8px',
                                    border: '1px solid #ddd'
                                }}
                            />
                            <IconButton
                                onClick={clearImage}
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
                                onClick={openCamera}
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