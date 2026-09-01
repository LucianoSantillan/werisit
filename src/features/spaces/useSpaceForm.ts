import { useState } from 'react';
import { Alert } from 'react-native';
import { Space } from '../../entities';
import { StoredSpace } from '../../entities/space/spacesStore';
import { createAndPersistSpace, updateAndPersistSpace } from './spacesPersistenceService';
import { useImagePicker } from '../../shared/hooks/useImagePicker';
import { deleteImageFile } from '../../shared/lib/image-operations';
import { logFormError } from '../../shared/lib/error-logging';
import { logger } from '../../shared/lib/file-logger';
import type { WriteIntent } from '../../shared/lib/tier-limits';

export interface UseSpaceFormProps {
  currentSpaceId: string | null;
  /** Returns whether the write is allowed; false means the caller already showed the paywall-CTA alert. */
  canWrite: (intent: WriteIntent) => boolean;
}

export function useSpaceForm({ currentSpaceId, canWrite }: UseSpaceFormProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, clearImage } = useImagePicker();
  const {
    imageUrl: statusImageUrl,
    setImageUrl: setStatusImageUrl,
    handlePickImage: handlePickStatusImage,
    clearImage: clearStatusImage,
  } = useImagePicker();
  const [editingSpace, setEditingSpace] = useState<StoredSpace | null>(null);
  // Track original images when editing to handle image replacement cancellation
  const [originalImages, setOriginalImages] = useState<{
    thumbnail?: string;
    status?: string;
  }>({});

  const resetForm = (shouldDeleteImage = false) => {
    setName('');
    if (shouldDeleteImage) {
      clearImage();
      clearStatusImage();
    } else {
      // Just clear the state without deleting the file
      // The file is now owned by the saved space
      setImageUrl('');
      setStatusImageUrl('');
    }
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (space: StoredSpace) => {
    setEditingSpace(space);
    setName(space.name);
    setImageUrl(space.image?.localUri || '');
    setStatusImageUrl(space.statusImage?.localUri || '');
    // Track original images to handle cancellation correctly
    setOriginalImages({
      thumbnail: space.image?.localUri,
      status: space.statusImage?.localUri,
    });
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    if (!canWrite('create')) return;

    try {
      logger.info('[useSpaceForm.handleSave] Starting save', {
        name,
        hasImage: !!imageUrl,
        imageUrl,
        hasStatusImage: !!statusImageUrl,
        statusImageUrl,
        parentSpaceId: currentSpaceId,
      });

      // Validate space before saving
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
        statusImage: statusImageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      if (!validationResult.success && validationResult.errors) {
        const errorMessages = validationResult.errors.map((err: { message: string }) => err.message).join('\n');
        Alert.alert('Validation Error', errorMessages);
        return;
      }

      // Create and persist space
      logger.info('[useSpaceForm.handleSave] Creating space with images', {
        imageUrl,
        statusImageUrl,
      });

      await createAndPersistSpace({
        name,
        image: imageUrl || undefined,
        statusImage: statusImageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      logger.info('[useSpaceForm.handleSave] Space created successfully');

      // Reset form and close modal
      setModalVisible(false);
      // Don't delete the images - they now belong to the saved space
      resetForm(false);
    } catch (error) {
      logger.error('[useSpaceForm.handleSave] Failed to create space', {
        error,
        name,
        imageUrl,
        statusImageUrl,
      });
      logFormError(error, 'create', 'space', {
        context: { name, hasImage: !!imageUrl, hasStatusImage: !!statusImageUrl, parentSpaceId: currentSpaceId },
      });
      Alert.alert('Error', `Failed to create space: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    // Delete the image when cancelling since it wasn't saved
    resetForm(true);
  };

  const handleUpdate = async () => {
    if (!editingSpace) return;
    if (!canWrite('edit')) return;

    try {
      // Validate space before updating
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
        statusImage: statusImageUrl || undefined,
      });

      if (!validationResult.success && validationResult.errors) {
        const errorMessages = validationResult.errors.map((err: { message: string }) => err.message).join('\n');
        Alert.alert('Validation Error', errorMessages);
        return;
      }

      // Update and persist space
      await updateAndPersistSpace(editingSpace.id, {
        name,
        image: imageUrl || undefined,
        statusImage: statusImageUrl || undefined,
      });

      // Reset form and close modal
      // Don't delete the images - they now belong to the updated space
      setEditModalVisible(false);
      setEditingSpace(null);
      resetForm(false);
      setOriginalImages({});
    } catch (error) {
      logFormError(error, 'update', 'space', {
        context: { spaceId: editingSpace.id, name, hasImage: !!imageUrl, hasStatusImage: !!statusImageUrl },
      });
      Alert.alert('Error', 'Failed to update space');
    }
  };

  const handleEditCancel = () => {
    // If user changed images during edit, delete only the NEW ones (not the originals)
    if (imageUrl && imageUrl !== originalImages.thumbnail) {
      logger.info('[useSpaceForm.handleEditCancel] Deleting temporary new thumbnail', {
        newImage: imageUrl,
        originalImage: originalImages.thumbnail,
      });
      deleteImageFile(imageUrl).catch((error) => {
        logger.error('[useSpaceForm.handleEditCancel] Failed to delete temporary thumbnail', {
          error,
          imageUrl,
        });
      });
    }
    if (statusImageUrl && statusImageUrl !== originalImages.status) {
      logger.info('[useSpaceForm.handleEditCancel] Deleting temporary new status image', {
        newImage: statusImageUrl,
        originalImage: originalImages.status,
      });
      deleteImageFile(statusImageUrl).catch((error) => {
        logger.error('[useSpaceForm.handleEditCancel] Failed to delete temporary status image', {
          error,
          statusImageUrl,
        });
      });
    }

    setEditModalVisible(false);
    setEditingSpace(null);
    // Don't delete original images - they already belong to the saved space
    resetForm(false);
    setOriginalImages({});
  };

  return {
    // Create modal state
    modalVisible,
    openCreateModal,

    // Edit modal state
    editModalVisible,
    openEditModal,

    // Form state
    name,
    setName,
    imageUrl,
    statusImageUrl,

    // Image pickers
    handlePickImage,
    clearImage,
    handlePickStatusImage,
    clearStatusImage,

    // Form actions
    handleSave,
    handleCancel,
    handleUpdate,
    handleEditCancel,
  };
}
