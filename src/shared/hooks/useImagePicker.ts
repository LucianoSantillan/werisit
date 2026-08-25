import { useState } from 'react';
import { showImagePickerOptions, deleteImageFile, takePhotoWithCamera, cropImage } from '../lib/image-operations';
import { logImageError } from '../lib/error-logging';

/**
 * Hook for managing image selection state
 * Provides convenient methods for picking, clearing, and managing image URLs
 */
export const useImagePicker = (initialImage?: string) => {
  const [imageUrl, setImageUrl] = useState(initialImage || '');

  const handlePickImage = () => {
    showImagePickerOptions((newUri) => {
      // Delete old image before setting new one to prevent storage leak
      if (imageUrl) {
        deleteImageFile(imageUrl).catch(err =>
          logImageError(err, 'delete', {
            context: { imageUrl, reason: 'replacing with new image' },
          })
        );
      }
      setImageUrl(newUri);
    });
  };

  const handleTakePhoto = async () => {
    // Delete old image before taking new one to prevent storage leak
    if (imageUrl) {
      deleteImageFile(imageUrl).catch(err =>
        logImageError(err, 'delete', {
          context: { imageUrl, reason: 'replacing with new photo' },
        })
      );
    }

    const newUri = await takePhotoWithCamera();
    if (newUri) {
      setImageUrl(newUri);
    }
  };

  const handleCropImage = async () => {
    if (!imageUrl) return;

    const cropped = await cropImage(imageUrl);
    if (cropped) {
      deleteImageFile(imageUrl).catch(err =>
        logImageError(err, 'delete', {
          context: { imageUrl, reason: 'replacing with cropped image' },
        })
      );
      setImageUrl(cropped);
    }
  };

  const clearImage = () => {
    // Delete the image file when clearing
    if (imageUrl) {
      deleteImageFile(imageUrl).catch(err =>
        logImageError(err, 'delete', {
          context: { imageUrl, reason: 'clearing image' },
        })
      );
    }
    setImageUrl('');
  };

  return {
    imageUrl,
    setImageUrl,
    handlePickImage,
    handleTakePhoto,
    handleCropImage,
    clearImage,
  };
};
