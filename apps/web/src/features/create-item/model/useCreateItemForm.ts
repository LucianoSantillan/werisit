import { useState, useRef } from 'react';
import { useForm } from 'react-hook-form';

import { CreateItemForm } from './types';

const empty: CreateItemForm = {
    name: '',
    description: '',
    imageUrl: '',
    quantity: 1,
};

export const useCreateItemForm = () => {
    const [form, setForm] = useState<CreateItemForm>(empty);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const [metadata, setMetadata] = useState<string>("");
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    const { control, handleSubmit, setValue, watch, getValues } = useForm({
        defaultValues: empty,
    });

    const openCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }, // Use back camera on mobile
                audio: false
            });

            streamRef.current = stream;
            setIsCameraOpen(true);

            // Wait for video element to be available
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            }, 100);
        } catch (error) {
            console.error('Error accessing camera:', error);
            setErrorMessage('Unable to access camera. Please check permissions.');
        }
    };

    const capturePhoto = () => {
        if (!videoRef.current) return;

        // Create canvas to capture the photo
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(videoRef.current, 0, 0);
            const imageData = canvas.toDataURL('image/jpeg', 0.9);
            setImagePreview(imageData);
            setValue('imageUrl', imageData);
        }

        closeCamera();
    };

    const closeCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setIsCameraOpen(false);
    };

    const clearImage = () => {
        setImagePreview(null);
        setValue('imageUrl', '');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return {
        form,
        errorMessage,
        fileInputRef,
        videoRef,
        metadata,
        setMetadata,
        control,
        setValue,
        getValues,
        imagePreview,
        isCameraOpen,
        openCamera,
        capturePhoto,
        closeCamera,
        clearImage,
    };
};