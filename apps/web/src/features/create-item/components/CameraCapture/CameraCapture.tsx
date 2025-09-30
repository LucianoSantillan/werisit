import { Box, Button, IconButton } from '@mui/material';
import PhotoCamera from '@mui/icons-material/PhotoCamera';
import CameraAlt from '@mui/icons-material/CameraAlt';
import Close from '@mui/icons-material/Close';
import { FC } from 'react';

import { useCamera } from '@/features/create-item/hooks/useCamera';

interface CameraCaptureProps {
    onImageCaptured: (imageUrl: string) => void;
    onImageCleared: () => void;
}

export const CameraCapture: FC<CameraCaptureProps> = ({ onImageCaptured, onImageCleared }) => {
    const camera = useCamera();

    const handleCapturePhoto = () => {
        const imageData = camera.capturePhoto();
        if (imageData) {
            onImageCaptured(imageData);
        }
    };

    const handleClearImage = () => {
        camera.clearImage();
        onImageCleared();
    };

    return (
        <Box mt={2}>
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
    );
};
