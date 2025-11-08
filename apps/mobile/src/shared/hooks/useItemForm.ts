import { useState } from 'react';
import { Alert } from 'react-native';
import { Item } from '@fordevreason/shared';
import { itemsStoreHelpers, StoredItem } from '../../features/items/itemsStore';
import { useImagePicker } from './useImagePicker';
import { analyzeImageForItem } from '../../features/ai-analysis/analyzeImage';
import { parseDateString, formatDateToString } from '../utils/dateFormatting';
import { logFormError, logAIError } from '../lib/error-logging';

export interface UseItemFormProps {
  currentSpaceId: string | null;
}

export function useItemForm({ currentSpaceId }: UseItemFormProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, clearImage } = useImagePicker();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [retired, setRetired] = useState(false);
  const [deletableDate, setDeletableDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [editingItem, setEditingItem] = useState<StoredItem | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);

  const resetForm = () => {
    setName('');
    setDescription('');
    clearImage();
    setTags([]);
    setTagInput('');
    setRetired(false);
    setDeletableDate('');
    setQuantity(1);
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (item: StoredItem) => {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description || '');
    setImageUrl(item.images?.[0] || '');
    setTags(item.tags || []);
    setRetired(item.retired || false);
    setDeletableDate(formatDateToString(item.deletableDate));
    setQuantity(item.quantity || 1);
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    console.log('[handleSave] Starting save with state:', { name, description, imageUrl, tags, tagsLength: tags.length, deletableDate });

    // Validate item before saving
    const images = imageUrl ? [imageUrl] : undefined;
    const parsedDate = parseDateString(deletableDate);
    const itemParams = {
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
      deletableDate: parsedDate,
      quantity,
    };

    console.log('[handleSave] Validating item with params:', itemParams);

    const validationResult = await Item.validate(itemParams);

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    // Create the item using the aggregate
    try {
      console.log('[handleSave] Creating item with params:', itemParams);
      const item = await Item.create(itemParams);

      console.log('[handleSave] Item created:', item.toJSON());

      const itemToSave = {
        ...item.toJSON(),
        spaceId: currentSpaceId || undefined,
        createdAt: new Date().toISOString(),
        deletableDate: parsedDate?.toISOString(),
      };

      console.log('[handleSave] Saving item to store:', itemToSave);

      // Save to Legend store (offline-first local storage)
      itemsStoreHelpers.addItem(itemToSave);

      // Reset form and close modal
      setModalVisible(false);
      resetForm();
    } catch (error) {
      logFormError(error, 'create', 'item', {
        context: { name, hasImage: !!imageUrl, spaceId: currentSpaceId },
      });
      Alert.alert('Error', 'Failed to create item');
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    resetForm();
  };

  const handleUpdate = async () => {
    if (!editingItem) return;

    // Validate item before updating
    const images = imageUrl ? [imageUrl] : undefined;
    const parsedDate = parseDateString(deletableDate);
    const validationResult = await Item.validate({
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
      deletableDate: parsedDate,
      quantity,
    });

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    try {
      console.log('[handleUpdate] Updating item with tags:', tags);
      const updates = {
        name,
        description: description || undefined,
        images,
        tags: tags.length > 0 ? tags : undefined,
        deletableDate: parsedDate?.toISOString(),
        retired,
        quantity,
      };
      console.log('[handleUpdate] Update payload:', updates);

      // Update the item in the store
      itemsStoreHelpers.updateItem(editingItem.id, updates);

      console.log('[handleUpdate] Item updated in store');

      // Reset form and close modal
      handleEditCancel();
    } catch (error) {
      logFormError(error, 'update', 'item', {
        context: { itemId: editingItem.id, name, hasImage: !!imageUrl },
      });
      Alert.alert('Error', 'Failed to update item');
    }
  };

  const handleEditCancel = () => {
    setEditModalVisible(false);
    setEditingItem(null);
    resetForm();
  };

  const handleAIHelper = async (extraInfo: string) => {
    if (!imageUrl) {
      Alert.alert('No Image', 'Please add an image first to use AI helper.');
      return;
    }

    try {
      setIsAnalyzingImage(true);

      const result = await analyzeImageForItem(imageUrl, extraInfo);

      console.log('AI analysis complete:', result);

      // Pre-fill the form with AI suggestions
      setName(result.name);
      if (result.tags && result.tags.length > 0) {
        setTags(result.tags);
      }
      if (result.quantity !== undefined) {
        setQuantity(result.quantity);
      }

      Alert.alert(
        'AI Suggestions Ready',
        'The name, tags, and quantity have been filled with AI suggestions. You can edit them before saving.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      logAIError(error, 'analyze', {
        context: { hasImage: !!imageUrl, operation: 'item analysis' },
      });
      Alert.alert(
        'AI Helper Failed',
        error instanceof Error ? error.message : 'Could not analyze the image. Please try again or fill manually.'
      );
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      if (tags.length >= 20) {
        Alert.alert('Tag Limit', 'Maximum 20 tags allowed');
        return;
      }
      if (trimmedTag.length > 30) {
        Alert.alert('Tag Too Long', 'Tag must be less than 30 characters');
        return;
      }
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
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
    description,
    setDescription,
    imageUrl,
    tags,
    tagInput,
    setTagInput,
    retired,
    setRetired,
    deletableDate,
    setDeletableDate,
    quantity,
    setQuantity,
    isAnalyzingImage,

    // Image picker
    handlePickImage,
    clearImage,

    // Tag management
    handleAddTag,
    handleRemoveTag,

    // AI helper
    handleAIHelper,

    // Form actions
    handleSave,
    handleCancel,
    handleUpdate,
    handleEditCancel,
  };
}
