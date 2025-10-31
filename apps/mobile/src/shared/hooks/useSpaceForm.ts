import { useState } from 'react';
import { Alert } from 'react-native';
import { Space } from '@fordevreason/shared';
import { spacesStoreHelpers, StoredSpace } from '../../features/spaces/spacesStore';
import { useImagePicker } from './useImagePicker';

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
      console.log('handleSaveSpace called with name:', name, 'imageUrl:', imageUrl, 'currentSpaceId:', currentSpaceId);

      // Validate space before saving
      console.log('About to validate space...');
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      console.log('Validation result:', validationResult);

      if (!validationResult.success && validationResult.errors) {
        // Show validation errors
        const errorMessages = validationResult.errors.map((err: { message: string }) => err.message);
        console.log('Validation errors:', errorMessages);
        Alert.alert('Validation Error', errorMessages.join('\n'));
        return;
      }

      // Create the space using the aggregate
      console.log('Creating space with params:', { name, image: imageUrl || undefined, parentSpaceId: currentSpaceId || undefined });

      const space = await Space.create({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      console.log('Space created successfully:', space.toJSON());

      // Generate visible ID for the space
      const visibleId = spacesStoreHelpers.generateNextVisibleId();
      console.log('Generated visible ID:', visibleId);

      // Save to Legend store (offline-first local storage)
      spacesStoreHelpers.addSpace({
        ...space.toJSON(),
        visibleId,
        createdAt: new Date().toISOString(),
      });

      console.log('Space saved to store with visible ID:', visibleId);

      // Reset form and close modal
      handleCancel();
    } catch (error) {
      console.error('Error in handleSaveSpace:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      Alert.alert('Error', `Failed to create space: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    resetForm();
  };

  const handleUpdate = async () => {
    if (!editingSpace) return;

    // Validate space before updating
    const validationResult = await Space.validate({
      name,
      image: imageUrl || undefined,
    });

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map((err: { message: string }) => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    try {
      // Update the space in the store
      spacesStoreHelpers.updateSpace(editingSpace.id, {
        name,
        image: imageUrl || undefined,
      });

      // Reset form and close modal
      handleEditCancel();
    } catch (error) {
      Alert.alert('Error', 'Failed to update space');
      console.error('Error updating space:', error);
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
