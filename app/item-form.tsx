import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Image, StyleSheet, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Item } from '../src/entities';
import * as Crypto from 'expo-crypto';
import { itemsStoreHelpers } from '../src/features/items/itemsStore';
import type { ImageRef } from '../src/shared/lib/firebase-image-storage';
import { useImagePicker } from '../src/shared/hooks/useImagePicker';
import { analyzeImageForItem } from '../src/features/ai-analysis/analyzeImage';
import { parseDateString, formatDateToString, formatDateInput } from '../src/shared/utils/dateFormatting';
import { AIExtraInfoModal } from '../src/widgets/item-form-modal/AIExtraInfoModal';
import { log, logAIError } from '../src/shared/lib/error-logging';
import { useAlert } from '../src/shared/contexts/AlertContext';
import { useSubscription } from '../src/features/subscription';

export default function ItemFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ itemId?: string; spaceId?: string; mode: 'create' | 'edit' }>();
  const { queueAlert } = useAlert();
  const { isEntitled } = useSubscription();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, handleTakePhoto, clearImage } = useImagePicker();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [retired, setRetired] = useState(false);
  const [deletableDate, setDeletableDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [showAIExtraInfoModal, setShowAIExtraInfoModal] = useState(false);

  const mode = params.mode || 'create';
  const isEditMode = mode === 'edit';

  // Auto-open camera when creating a new item
  useEffect(() => {
    if (!isEditMode) {
      // Small delay to ensure the screen is fully mounted
      const timer = setTimeout(() => {
        handleTakePhoto();
      }, 300);

      return () => clearTimeout(timer);
    }
  }, []);

  // Load item data if editing
  useEffect(() => {
    if (isEditMode && params.itemId) {
      const item = itemsStoreHelpers.getItem(params.itemId);
      if (item) {
        setName(item.name);
        setDescription(item.description || '');
        setImageUrl(item.images?.[0]?.localUri || '');
        setTags(item.tags || []);
        setRetired(item.retired || false);
        setDeletableDate(formatDateToString(item.deletableDate));
        setQuantity(item.quantity || 1);
      }
    }
  }, [isEditMode, params.itemId]);

  const handleDeletableDateChange = (text: string) => {
    const formatted = formatDateInput(text);
    setDeletableDate(formatted);
  };

  const handleAIHelper = async (extraInfo: string) => {
    if (!imageUrl) {
      Alert.alert(t('itemForm.noImageTitle'), t('itemForm.noImageMessage'));
      return;
    }

    if (!isEntitled) {
      Alert.alert(
        t('itemForm.subscriptionRequiredTitle'),
        t('itemForm.aiHelperPremiumMessage'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('itemForm.upgrade'), onPress: () => router.push('/subscription') },
        ]
      );
      return;
    }

    try {
      setIsAnalyzingImage(true);
      console.log('Starting AI analysis with extra info:', extraInfo);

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

      // Set the extra info as the description
      if (extraInfo.trim()) {
        setDescription(extraInfo.trim());
      }

    } catch (error) {
      logAIError(error, 'analyze', {
        context: {
          hasImage: !!imageUrl,
          operation: 'item analysis',
          extraInfoProvided: !!extraInfo
        },
        tags: { screen: 'item-form' },
        extra: { screen: 'item-form', operation: 'AI analyze' },
      });
      Alert.alert(
        t('itemForm.aiHelperFailedTitle'),
        error instanceof Error ? error.message : t('itemForm.aiHelperFailedMessage')
      );
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      if (tags.length >= 20) {
        Alert.alert(t('itemForm.tagLimitTitle'), t('itemForm.tagLimitMessage'));
        return;
      }
      if (trimmedTag.length > 30) {
        Alert.alert(t('itemForm.tagTooLongTitle'), t('itemForm.tagTooLongMessage'));
        return;
      }
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setImageUrl('');
    setTags([]);
    setTagInput('');
    setDeletableDate('');
    setQuantity(1);
  };

  const FREE_TIER_ITEM_LIMIT = 30;

  const saveItem = async () => {
    console.log('[saveItem] Starting save with state:', { name, description, imageUrl, tags, tagsLength: tags.length, deletableDate });

    if (!isEditMode && !isEntitled) {
      const activeItemCount = itemsStoreHelpers.getAllItems().filter((item) => !item.deletedAt).length;
      if (activeItemCount >= FREE_TIER_ITEM_LIMIT) {
        Alert.alert(
          t('itemForm.subscriptionRequiredTitle'),
          t('itemForm.freeTierLimitMessage', { limit: FREE_TIER_ITEM_LIMIT }),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('itemForm.upgrade'), onPress: () => router.push('/subscription') },
          ]
        );
        return false;
      }
    }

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

    console.log('[saveItem] Validating item with params:', itemParams);

    const validationResult = await Item.validate(itemParams);

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert(t('itemForm.validationErrorTitle'), errorMessages.join('\n'));
      return false;
    }

    // Create or update the item
    try {
      if (isEditMode && params.itemId) {
        // Update existing item
        const existingItem = itemsStoreHelpers.getItem(params.itemId);
        const imageRefs = images?.map((uri) => {
          const existing = existingItem?.images?.find((img) => img.localUri === uri);
          return existing || { id: Crypto.randomUUID(), localUri: uri, downloadUrl: null };
        });
        const updates = {
          name,
          description: description || undefined,
          images: imageRefs,
          tags: tags.length > 0 ? tags : undefined,
          deletableDate: parsedDate?.toISOString(),
          retired,
          quantity,
        };
        itemsStoreHelpers.updateItem(params.itemId, updates);
      } else {
        // Create new item
        console.log('[saveItem] Creating item with params:', itemParams);
        const item = await Item.create(itemParams);

        console.log('[saveItem] Item created:', item.toJSON());

        const itemJson = item.toJSON();
        const itemToSave = {
          ...itemJson,
          images: itemJson.images?.map((uri: string): ImageRef => ({
            id: Crypto.randomUUID(),
            localUri: uri,
            downloadUrl: null,
          })),
          spaceId: params.spaceId || undefined,
          createdAt: new Date().toISOString(),
          deletableDate: parsedDate?.toISOString(),
        };

        console.log('[saveItem] Saving item to store:', itemToSave);

        // Save to Legend store (offline-first local storage)
        itemsStoreHelpers.addItem(itemToSave);

        // Queue alert to update space status if item was created in a space
        if (params.spaceId) {
          queueAlert({
            message: t('itemForm.itemAddedMessage'),
            actionText: t('itemForm.updateStatusAction'),
            data: { spaceId: params.spaceId },
          });
        }
      }

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const errorContext = {
        mode: isEditMode ? 'edit' : 'create',
        itemId: params.itemId,
        spaceId: params.spaceId,
        hasName: !!name,
        hasDescription: !!description,
        hasImage: !!imageUrl,
        tagsCount: tags.length,
        hasDeletableDate: !!deletableDate,
      };

      log.error(error, 'Error saving item', {
        contexts: { itemForm: errorContext },
        tags: {
          screen: 'item-form',
          action: 'save',
          mode: isEditMode ? 'edit' : 'create',
        },
      });

      Alert.alert(
        t('common.error'),
        isEditMode
          ? t('itemForm.saveErrorUpdate', { error: errorMessage })
          : t('itemForm.saveErrorCreate', { error: errorMessage })
      );
      return false;
    }
  };

  const handleSave = async () => {
    const success = await saveItem();
    if (success) {
      // Navigate back (stays in current space)
      router.back();
    }
  };

  const handleSaveAndContinue = async () => {
    const success = await saveItem();
    if (success) {
      // Reset form and open camera for next item
      resetForm();
      setTimeout(() => {
        handleTakePhoto();
      }, 300);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.nameLabel')}</Text>
            <TextInput
              style={[styles.input, styles.nameInput]}
              value={name}
              onChangeText={setName}
              placeholder={t('itemForm.namePlaceholder')}
              placeholderTextColor="#999"
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.descriptionLabel')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={t('itemForm.descriptionPlaceholder')}
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.quantityLabel')}</Text>
            <View style={styles.quantityRow}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(Math.max(0, quantity - 1))}
              >
                <Text style={styles.quantityButtonText}>-</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.quantityInput}
                value={quantity.toString()}
                onChangeText={(text) => {
                  const num = parseInt(text) || 0;
                  setQuantity(Math.max(0, num));
                }}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => setQuantity(quantity + 1)}
              >
                <Text style={styles.quantityButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.photoLabel')}</Text>
            {imageUrl ? (
              <View>
                <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                <TouchableOpacity
                  style={styles.clearImageButton}
                  onPress={clearImage}
                >
                  <Text style={styles.clearImageText}>✕ {t('itemForm.clearPhoto')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.photoButton}
                onPress={handlePickImage}
              >
                <Text style={styles.photoButtonText}>+ {t('itemForm.addPhoto')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {imageUrl && (
            <TouchableOpacity
              style={styles.aiHelperButton}
              onPress={() => setShowAIExtraInfoModal(true)}
              disabled={isAnalyzingImage}
            >
              <Text style={styles.aiHelperText}>
                {isAnalyzingImage ? `✨ ${t('itemForm.aiHelperAnalyzing')}` : `✨ ${t('itemForm.aiHelper')}`}
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.tagsLabel')}</Text>
            <View style={styles.tagInputRow}>
              <TextInput
                style={[styles.input, styles.tagInput]}
                value={tagInput}
                onChangeText={setTagInput}
                placeholder={t('itemForm.tagPlaceholder')}
                placeholderTextColor="#999"
                onSubmitEditing={handleAddTag}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={styles.addTagButton}
                onPress={handleAddTag}
              >
                <Text style={styles.addTagButtonText}>+</Text>
              </TouchableOpacity>
            </View>
            {tags.length > 0 && (
              <View style={styles.tagsContainer}>
                {tags.map((tag, index) => (
                  <View key={index} style={styles.tag}>
                    <Text style={styles.tagText}>{tag}</Text>
                    <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                      <Text style={styles.tagRemove}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.deletableDateLabel')}</Text>
            <TextInput
              style={styles.input}
              value={deletableDate}
              onChangeText={handleDeletableDateChange}
              placeholder={t('itemForm.deletableDatePlaceholder')}
              placeholderTextColor="#999"
              keyboardType="numeric"
              maxLength={8}
            />
            <Text style={styles.dateHint}>
              {t('itemForm.deletableDateHint')}
            </Text>
          </View>

          {isEditMode && (
            <View style={styles.inputContainer}>
              <View style={styles.switchRow}>
                <View style={styles.switchLabelContainer}>
                  <Text style={styles.label}>{t('itemForm.retiredLabel')}</Text>
                  <Text style={styles.switchDescription}>
                    {t('itemForm.retiredDescription')}
                  </Text>
                </View>
                <Switch
                  value={retired}
                  onValueChange={setRetired}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={retired ? '#2196F3' : '#f4f3f4'}
                />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={handleCancel}
          >
            <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
          </TouchableOpacity>

          {/* {!isEditMode && (
            <TouchableOpacity
              style={[styles.button, styles.saveAndContinueButton]}
              onPress={handleSaveAndContinue}
            >
              <Text style={styles.saveAndContinueButtonText}>Save & Continue</Text>
            </TouchableOpacity>
          )} */}

          <TouchableOpacity
            style={[styles.button, styles.saveButton]}
            onPress={handleSave}
          >
            <Text style={styles.saveButtonText}>
              {isEditMode ? t('itemForm.update') : t('common.save')}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* AI Extra Info Modal */}
      <AIExtraInfoModal
        visible={showAIExtraInfoModal}
        onCancel={() => setShowAIExtraInfoModal(false)}
        onSubmit={(extraInfo) => {
          setShowAIExtraInfoModal(false);
          handleAIHelper(extraInfo);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#2196F3',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  photoButtonText: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '600',
  },
  imagePreview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  clearImageButton: {
    marginTop: 8,
    padding: 8,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  clearImageText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  aiHelperButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 16,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHelperText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagInput: {
    flex: 1,
  },
  addTagButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTagButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '300',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  tagText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '500',
  },
  tagRemove: {
    fontSize: 16,
    color: '#1976D2',
    fontWeight: '600',
  },
  dateHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 16,
  },
  switchDescription: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    backgroundColor: '#2196F3',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  saveAndContinueButton: {
    backgroundColor: '#4CAF50',
  },
  saveAndContinueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  nameInput: {
    minHeight: 60,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '600',
  },
  quantityInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    color: '#333',
    backgroundColor: '#fff',
    textAlign: 'center',
    fontWeight: '600',
  },
});
