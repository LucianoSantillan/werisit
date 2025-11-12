import { useState } from 'react';
import { Alert } from 'react-native';
import { Space } from '@fordevreason/shared';
import { StoredSpace } from '../../features/spaces/spacesStore';
import { createAndPersistSpace, updateAndPersistSpace } from '../../features/spaces/spacesPersistenceService';
import { useImagePicker } from './useImagePicker';
import { logFormError } from '../lib/error-logging';
import { logger } from '../lib/file-logger';

export interface UseSpaceFormProps {
  currentSpaceId: string | null;
}

export function useSpaceForm({ currentSpaceId }: UseSpaceFormProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, clearImage } = useImagePicker();
  const [editingSpace, setEditingSpace] = useState<StoredSpace | null>(null);

  const resetForm = (shouldDeleteImage = false) => {
    setName('');
    if (shouldDeleteImage) {
      clearImage();
    } else {
      // Just clear the state without deleting the file
      // The file is now owned by the saved space
      setImageUrl('');
    }
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (space: StoredSpace) => {
    setEditingSpace(space);
    setName(space.name);
    setImageUrl(space.image || '');
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    try {
      logger.info('[useSpaceForm.handleSave] Starting save', {
        name,
        hasImage: !!imageUrl,
        imageUrl,
        parentSpaceId: currentSpaceId,
      });

      // Validate space before saving
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      if (!validationResult.success && validationResult.errors) {
        const errorMessages = validationResult.errors.map((err: { message: string }) => err.message).join('\n');
        Alert.alert('Validation Error', errorMessages);
        return;
      }

      // Create and persist space
      logger.info('[useSpaceForm.handleSave] Creating space with image', {
        imageUrl,
      });

      await createAndPersistSpace({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      logger.info('[useSpaceForm.handleSave] Space created successfully');

      // Reset form and close modal
      setModalVisible(false);
      // Don't delete the image - it now belongs to the saved space
      resetForm(false);
    } catch (error) {
      logger.error('[useSpaceForm.handleSave] Failed to create space', {
        error,
        name,
        imageUrl,
      });
      logFormError(error, 'create', 'space', {
        context: { name, hasImage: !!imageUrl, parentSpaceId: currentSpaceId },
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

    try {
      // Validate space before updating
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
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
      });

      // Reset form and close modal
      // Don't delete the image - it now belongs to the updated space
      setEditModalVisible(false);
      setEditingSpace(null);
      resetForm(false);
    } catch (error) {
      logFormError(error, 'update', 'space', {
        context: { spaceId: editingSpace.id, name, hasImage: !!imageUrl },
      });
      Alert.alert('Error', 'Failed to update space');
    }
  };

  const handleEditCancel = () => {
    setEditModalVisible(false);
    setEditingSpace(null);
    // Delete the image when cancelling since changes weren't saved
    resetForm(true);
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

    // Image picker
    handlePickImage,
    clearImage,

    // Form actions
    handleSave,
    handleCancel,
    handleUpdate,
    handleEditCancel,
  };
}
