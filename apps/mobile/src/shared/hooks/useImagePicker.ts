import { useState } from 'react';
import { showImagePickerOptions, deleteImageFile } from '../lib/image-operations';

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
          console.error('[useImagePicker] Failed to delete old image:', err)
        );
      }
      setImageUrl(newUri);
    });
  };

  const clearImage = () => {
    // Delete the image file when clearing
    if (imageUrl) {
      deleteImageFile(imageUrl).catch(err =>
        console.error('[useImagePicker] Failed to delete image:', err)
      );
    }
    setImageUrl('');
  };

  return {
    imageUrl,
    setImageUrl,
    handlePickImage,
    clearImage,
  };
};
