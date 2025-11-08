import { useState } from 'react';
import { Alert } from 'react-native';
import { Space } from '@fordevreason/shared';
import { StoredSpace } from '../../features/spaces/spacesStore';
import { createAndPersistSpace, updateAndPersistSpace } from '../../features/spaces/spacesPersistenceService';
import { useImagePicker } from './useImagePicker';
import { logFormError } from '../lib/error-logging';

export interface UseSpaceFormProps {
  currentSpaceId: string | null;
}

export function useSpaceForm({ currentSpaceId }: UseSpaceFormProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, clearImage } = useImagePicker();
  const [editingSpace, setEditingSpace] = useState<StoredSpace | null>(null);

  const resetForm = () => {
    setName('');
    clearImage();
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
      await createAndPersistSpace({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      // Reset form and close modal
      setModalVisible(false);
      resetForm();
    } catch (error) {
      logFormError(error, 'create', 'space', {
        context: { name, hasImage: !!imageUrl, parentSpaceId: currentSpaceId },
      });
      Alert.alert('Error', `Failed to create space: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    resetForm();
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
      handleEditCancel();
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
    resetForm();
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
