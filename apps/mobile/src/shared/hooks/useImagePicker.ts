import { useState } from 'react';
import { showImagePickerOptions } from '../lib/image-operations';

/**
 * Hook for managing image selection state
 * Provides convenient methods for picking, clearing, and managing image URLs
 */
export const useImagePicker = (initialImage?: string) => {
  const [imageUrl, setImageUrl] = useState(initialImage || '');

  const handlePickImage = () => {
    showImagePickerOptions(setImageUrl);
  };

  const clearImage = () => {
    setImageUrl('');
  };

  return {
    imageUrl,
    setImageUrl,
    handlePickImage,
    clearImage,
  };
};
