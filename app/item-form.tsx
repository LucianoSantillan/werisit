import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Image, StyleSheet, Switch, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Item } from '../src/entities';
import * as Crypto from 'expo-crypto';
import { itemsStoreHelpers } from '../src/entities/item/itemsStore';
import type { ImageRef } from '../src/shared/lib/firebase-image-storage';
import { useImagePicker } from '../src/shared/hooks/useImagePicker';
import { analyzeImageForItem } from '../src/features/ai-analysis/analyzeImage';
import { parseDateString, formatDateToString, formatDateInput } from '../src/shared/utils/dateFormatting';
import { AIExtraInfoModal } from '../src/widgets/item-form-modal/AIExtraInfoModal';
import { log, logAIError } from '../src/shared/lib/error-logging';
import { useAlert } from '../src/shared/contexts/AlertContext';
import { useSubscription } from '../src/features/subscription';
import { colors } from '../src/shared/theme/colors';

export default function ItemFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ itemId?: string; spaceId?: string; mode: 'create' | 'edit' }>();
  const { queueAlert } = useAlert();
  const { isEntitled } = useSubscription();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, handleTakePhoto, handleCropImage, clearImage } = useImagePicker();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [retired, setRetired] = useState(false);
  const [deletableDate, setDeletableDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [showAIExtraInfoModal, setShowAIExtraInfoModal] = useState(false);
  const [suggestedFields, setSuggestedFields] = useState({ name: false, tags: false, quantity: false });
  const [aiSnapshot, setAiSnapshot] = useState<{ name: string; description: string; tags: string[]; quantity: number } | null>(null);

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

  const showAIPaywall = () => {
    Alert.alert(
      t('itemForm.subscriptionRequiredTitle'),
      t('itemForm.aiHelperPremiumMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('itemForm.upgrade'), onPress: () => router.push('/subscription') },
      ]
    );
  };

  const clearSuggestedField = (field: keyof typeof suggestedFields) => {
    setSuggestedFields((prev) => (prev[field] ? { ...prev, [field]: false } : prev));
  };

  const handleAICtaPress = () => {
    if (!isEntitled) {
      showAIPaywall();
      return;
    }
    handleAIHelper('');
  };

  const handleAIContextSubmit = (extraInfo: string) => {
    setShowAIExtraInfoModal(false);
    if (!isEntitled) {
      showAIPaywall();
      return;
    }
    handleAIHelper(extraInfo);
  };

  const handleUndo = () => {
    if (!aiSnapshot) return;
    setName(aiSnapshot.name);
    setDescription(aiSnapshot.description);
    setTags(aiSnapshot.tags);
    setQuantity(aiSnapshot.quantity);
    setSuggestedFields({ name: false, tags: false, quantity: false });
    setAiSnapshot(null);
  };

  const handleAIHelper = async (extraInfo: string) => {
    if (!imageUrl) {
      Alert.alert(t('itemForm.noImageTitle'), t('itemForm.noImageMessage'));
      return;
    }

    const preAnalysisSnapshot = { name, description, tags, quantity };

    try {
      setIsAnalyzingImage(true);

      const result = await analyzeImageForItem(imageUrl, extraInfo);

      setAiSnapshot(preAnalysisSnapshot);

      // Pre-fill the form with AI suggestions
      setName(result.name);
      const nextSuggested = { name: true, tags: false, quantity: false };
      if (result.tags && result.tags.length > 0) {
        setTags(result.tags);
        nextSuggested.tags = true;
      }
      if (result.quantity !== undefined) {
        setQuantity(result.quantity);
        nextSuggested.quantity = true;
      }
      setSuggestedFields(nextSuggested);

      // Set the extra info as the description (not an AI suggestion — it's the user's own text)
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
      clearSuggestedField('tags');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
    clearSuggestedField('tags');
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
        const item = await Item.create(itemParams);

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
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inputContainer}>
            <Text style={styles.label}>{t('itemForm.photoLabel')}</Text>
            {imageUrl ? (
              <View>
                <Image source={{ uri: imageUrl }} style={styles.imagePreview} resizeMode="contain" />
                <View style={styles.imageActionsRow}>
                  <TouchableOpacity
                    style={styles.cropImageButton}
                    onPress={handleCropImage}
                  >
                    <Text style={styles.clearImageText}>✂️ {t('itemForm.cropPhoto')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.clearImageButton}
                    onPress={clearImage}
                  >
                    <Text style={styles.clearImageText}>✕ {t('itemForm.clearPhoto')}</Text>
                  </TouchableOpacity>
                </View>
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
            <View style={styles.aiCtaContainer}>
              <TouchableOpacity
                style={[styles.aiCtaButton, isAnalyzingImage && styles.aiCtaButtonDisabled]}
                onPress={handleAICtaPress}
                disabled={isAnalyzingImage}
              >
                <Text style={styles.aiCtaLabel}>
                  {isAnalyzingImage ? `✨ ${t('itemForm.aiHelperAnalyzing')}` : `✨ ${t('itemForm.aiCtaLabel')}`}
                </Text>
              </TouchableOpacity>
              <View style={styles.aiCtaHintRow}>
                {!isEntitled && (
                  <View style={styles.proBadge}>
                    <Text style={styles.proBadgeText}>🔒 {t('itemForm.proBadge')}</Text>
                  </View>
                )}
                <Text style={styles.aiCtaHint}>{t('itemForm.aiCtaHint')}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowAIExtraInfoModal(true)}
                disabled={isAnalyzingImage}
              >
                <Text style={styles.aiAddContextLink}>{t('itemForm.aiAddContext')}</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.labelInRow}>{t('itemForm.nameLabel')}</Text>
              {suggestedFields.name && (
                <Text style={styles.aiSuggestedBadge}>✨ {t('itemForm.aiSuggestedBadge')}</Text>
              )}
            </View>
            <TextInput
              style={[styles.input, styles.nameInput, suggestedFields.name && styles.aiSuggestedMark]}
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearSuggestedField('name');
              }}
              placeholder={t('itemForm.namePlaceholder')}
              placeholderTextColor={colors.textMuted}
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
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.labelInRow}>{t('itemForm.quantityLabel')}</Text>
              {suggestedFields.quantity && (
                <Text style={styles.aiSuggestedBadge}>✨ {t('itemForm.aiSuggestedBadge')}</Text>
              )}
            </View>
            <View style={[styles.quantityRow, suggestedFields.quantity && styles.aiSuggestedMark]}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => {
                  setQuantity(Math.max(0, quantity - 1));
                  clearSuggestedField('quantity');
                }}
              >
                <Text style={styles.quantityButtonText}>-</Text>
              </TouchableOpacity>
              <TextInput
                style={styles.quantityInput}
                value={quantity.toString()}
                onChangeText={(text) => {
                  const num = parseInt(text) || 0;
                  setQuantity(Math.max(0, num));
                  clearSuggestedField('quantity');
                }}
                keyboardType="numeric"
              />
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => {
                  setQuantity(quantity + 1);
                  clearSuggestedField('quantity');
                }}
              >
                <Text style={styles.quantityButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.labelInRow}>{t('itemForm.tagsLabel')}</Text>
              {suggestedFields.tags && (
                <Text style={styles.aiSuggestedBadge}>✨ {t('itemForm.aiSuggestedBadge')}</Text>
              )}
            </View>
            <View style={[styles.tagInputRow, suggestedFields.tags && styles.aiSuggestedMark]}>
              <TextInput
                style={[styles.input, styles.tagInput]}
                value={tagInput}
                onChangeText={setTagInput}
                placeholder={t('itemForm.tagPlaceholder')}
                placeholderTextColor={colors.textMuted}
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
            {aiSnapshot && (
              <TouchableOpacity style={styles.aiUndoButton} onPress={handleUndo}>
                <Text style={styles.aiUndoText}>↩ {t('itemForm.aiUndo')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Expiration date input hidden temporarily — not working correctly */}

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
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={retired ? colors.primary : '#f4f3f4'}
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
        onSubmit={handleAIContextSubmit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  scrollViewContent: {
    paddingBottom: 48,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  photoButtonText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
  },
  imagePreview: {
    width: '100%',
    height: 300,
    borderRadius: 8,
    backgroundColor: colors.background,
  },
  imageActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  cropImageButton: {
    flex: 1,
    padding: 8,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  clearImageButton: {
    flex: 1,
    padding: 8,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 8,
  },
  clearImageText: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '600',
  },
  aiCtaContainer: {
    marginTop: 12,
    marginBottom: 16,
  },
  aiCtaButton: {
    backgroundColor: colors.aiAccent,
    borderRadius: 8,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiCtaButtonDisabled: {
    opacity: 0.6,
  },
  aiCtaLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  aiCtaHintRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  aiCtaHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
  proBadge: {
    backgroundColor: colors.aiAccentSoft,
    borderRadius: 16,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.aiAccent,
    textTransform: 'uppercase',
  },
  aiAddContextLink: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  labelInRow: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  aiSuggestedBadge: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.aiAccent,
  },
  aiSuggestedMark: {
    borderLeftWidth: 3,
    borderLeftColor: colors.aiAccent,
    paddingLeft: 8,
  },
  aiUndoButton: {
    marginTop: 8,
    marginBottom: 8,
    alignSelf: 'center',
  },
  aiUndoText: {
    fontSize: 14,
    color: colors.textMuted,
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
    backgroundColor: colors.primary,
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
    backgroundColor: colors.primaryLight,
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  tagText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  tagRemove: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
  },
  dateHint: {
    fontSize: 12,
    color: colors.textMuted,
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
    color: colors.textMuted,
    marginTop: 4,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textMuted,
  },
  saveButton: {
    backgroundColor: colors.primary,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  saveAndContinueButton: {
    backgroundColor: colors.success,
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
    backgroundColor: colors.primary,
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
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    textAlign: 'center',
    fontWeight: '600',
  },
});
