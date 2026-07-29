import { useState } from 'react';
import { Alert } from 'react-native';
import * as Sentry from '@sentry/react-native';
import { Item } from '../../entities';
import { itemsStoreHelpers, StoredItem } from '../../features/items/itemsStore';
import { useImagePicker } from './useImagePicker';
import { analyzeImageForItem } from '../../features/ai-analysis/analyzeImage';
import { parseDateString, formatDateToString } from '../utils/dateFormatting';
import { logFormError, logAIError } from '../lib/error-logging';
import * as Crypto from 'expo-crypto';
import type { ImageRef } from '../lib/firebase-image-storage';
import { useSubscription } from '../../features/subscription';

export interface UseItemFormProps {
  currentSpaceId: string | null;
}

// Free-tier item cap. Subscribers (isEntitled) bypass this.
export const FREE_TIER_ITEM_LIMIT = 30;

export function useItemForm({ currentSpaceId }: UseItemFormProps) {
  const { isEntitled } = useSubscription();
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
    setImageUrl(item.images?.[0]?.localUri || '');
    setTags(item.tags || []);
    setRetired(item.retired || false);
    setDeletableDate(formatDateToString(item.deletableDate));
    setQuantity(item.quantity || 1);
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    console.log('[handleSave] Starting save with state:', { name, description, imageUrl, tags, tagsLength: tags.length, deletableDate });

    if (!isEntitled && itemsStoreHelpers.getCount() >= FREE_TIER_ITEM_LIMIT) {
      Alert.alert(
        'Free limit reached',
        `You've reached the free limit of ${FREE_TIER_ITEM_LIMIT} items. Upgrade support is coming soon.`
      );
      return;
    }

    // Validate item before saving
    const images = imageUrl ? [imageUrl] : undefined;
    const parsedDate = parseDateString(deletableDate);
    const itemParams: {
      name: string;
      description?: string;
      images?: string[];
      tags?: string[];
      deletableDate?: Date;
      quantity?: number;
    } = {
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

      const itemJson = item.toJSON();
      const itemToSave: StoredItem = {
        id: itemJson.id,
        name: itemJson.name,
        description: itemJson.description,
        images: itemJson.images?.map((uri: string): ImageRef => ({
          id: Crypto.randomUUID(),
          localUri: uri,
          downloadUrl: null,
        })),
        tags: itemJson.tags,
        quantity: itemJson.quantity,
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
    const updateParams: {
      name: string;
      description?: string;
      images?: string[];
      tags?: string[];
      deletableDate?: Date;
      quantity?: number;
    } = {
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
      deletableDate: parsedDate,
      quantity,
    };
    const validationResult = await Item.validate(updateParams);

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    try {
      console.log('[handleUpdate] Updating item with tags:', tags);
      // Convert string images to ImageRef, reusing existing IDs where possible
      const existingImages = editingItem.images || [];
      let updatedImageRefs: ImageRef[] | undefined;
      if (images) {
        updatedImageRefs = images.map((uri: string) => {
          // Reuse existing ImageRef if the localUri matches (image wasn't changed)
          const existing = existingImages.find(img => img.localUri === uri);
          return existing || { id: Crypto.randomUUID(), localUri: uri, downloadUrl: null };
        });
      }

      const updates = {
        name,
        description: description || undefined,
        images: updatedImageRefs,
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

    console.log('[handleAIHelper] gate check', { isEntitled });

    if (!isEntitled) {
      Alert.alert('Subscription required', 'AI helper is a premium feature. Upgrade support is coming soon.');
      return;
    }

    try {
      setIsAnalyzingImage(true);

      const result = await analyzeImageForItem(imageUrl, extraInfo);

      console.log('AI analysis complete:', result);

      // Log the received result to Sentry
      Sentry.captureMessage('AI Helper - Result Received in Form', {
        level: 'info',
        contexts: {
          ai_result_received: {
            result_quantity: result.quantity,
            result_quantity_type: typeof result.quantity,
            result_quantity_undefined: result.quantity === undefined,
            result_name: result.name,
            result_tags_count: result.tags?.length || 0,
            full_result: JSON.stringify(result),
          },
        },
        tags: {
          feature: 'form',
          action: 'ai_result_received',
        },
      });

      // Pre-fill the form with AI suggestions
      setName(result.name);
      if (result.tags && result.tags.length > 0) {
        setTags(result.tags);
      }

      const quantityToSet = result.quantity !== undefined ? result.quantity : 1;
      setQuantity(quantityToSet);

      // Set the extra info as the description
      if (extraInfo.trim()) {
        setDescription(extraInfo.trim());
      }

      // Log what was actually set in the form
      Sentry.captureMessage('AI Helper - Values Set in Form', {
        level: 'info',
        contexts: {
          form_values_set: {
            quantity_set: quantityToSet,
            quantity_was_undefined: result.quantity === undefined,
            original_quantity: result.quantity,
          },
        },
        tags: {
          feature: 'form',
          action: 'ai_values_set',
        },
      });

      // Debug alert to see what AI returned
      Alert.alert(
        'AI Analysis Debug',
        `Name: ${result.name}\n\nQuantity from AI: ${result.quantity}\nQuantity set: ${quantityToSet}\nQuantity undefined?: ${result.quantity === undefined}\n\nTags: ${result.tags?.join(', ') || 'none'}\n\nFull result: ${JSON.stringify(result, null, 2)}`,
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
