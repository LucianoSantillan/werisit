import { Modal, View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Image, StyleSheet, Switch } from 'react-native';
import { useState } from 'react';
import { formatDateInput } from '../../shared/utils/dateFormatting';
import { AIExtraInfoModal } from './AIExtraInfoModal';

interface ItemFormModalProps {
  visible: boolean;
  mode: 'create' | 'edit';
  name: string;
  description: string;
  imageUrl: string;
  tags: string[];
  tagInput: string;
  retired: boolean;
  deletableDate: string;
  quantity: number;
  isAnalyzingImage: boolean;
  onNameChange: (text: string) => void;
  onDescriptionChange: (text: string) => void;
  onTagInputChange: (text: string) => void;
  onRetiredChange: (value: boolean) => void;
  onDeletableDateChange: (text: string) => void;
  onQuantityChange: (quantity: number) => void;
  onPickImage: () => void;
  onClearImage: () => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onAIHelper: (extraInfo: string) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function ItemFormModal({
  visible,
  mode,
  name,
  description,
  imageUrl,
  tags,
  tagInput,
  retired,
  deletableDate,
  quantity,
  isAnalyzingImage,
  onNameChange,
  onDescriptionChange,
  onTagInputChange,
  onRetiredChange,
  onDeletableDateChange,
  onQuantityChange,
  onPickImage,
  onClearImage,
  onAddTag,
  onRemoveTag,
  onAIHelper,
  onCancel,
  onSave,
}: ItemFormModalProps) {
  const [showAIExtraInfoModal, setShowAIExtraInfoModal] = useState(false);

  const handleDeletableDateChange = (text: string) => {
    const formatted = formatDateInput(text);
    onDeletableDateChange(formatted);
  };

  const handleAIHelperPress = () => {
    if (!imageUrl) {
      return;
    }
    setShowAIExtraInfoModal(true);
  };

  const handleAIExtraInfoSubmit = (extraInfo: string) => {
    setShowAIExtraInfoModal(false);
    onAIHelper(extraInfo);
  };

  const handleAIExtraInfoCancel = () => {
    setShowAIExtraInfoModal(false);
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={() => {}}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>
            {mode === 'create' ? 'Add New Item' : 'Edit Item'}
          </Text>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={onNameChange}
                placeholder="Enter name"
                placeholderTextColor="#999"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={onDescriptionChange}
                placeholder="Enter description"
                placeholderTextColor="#999"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Quantity</Text>
              <View style={styles.quantityRow}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => onQuantityChange(Math.max(0, quantity - 1))}
                >
                  <Text style={styles.quantityButtonText}>-</Text>
                </TouchableOpacity>
                <TextInput
                  style={styles.quantityInput}
                  value={quantity.toString()}
                  onChangeText={(text) => {
                    const num = parseInt(text) || 0;
                    onQuantityChange(Math.max(0, num));
                  }}
                  keyboardType="numeric"
                />
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => onQuantityChange(quantity + 1)}
                >
                  <Text style={styles.quantityButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Photo</Text>
              {imageUrl ? (
                <View>
                  <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                  <TouchableOpacity
                    style={styles.clearImageButton}
                    onPress={onClearImage}
                  >
                    <Text style={styles.clearImageText}>✕ Clear Photo</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.photoButton}
                  onPress={onPickImage}
                >
                  <Text style={styles.photoButtonText}>+ Add Photo</Text>
                </TouchableOpacity>
              )}
            </View>

            {imageUrl && (
              <TouchableOpacity
                style={styles.aiHelperButton}
                onPress={handleAIHelperPress}
                disabled={isAnalyzingImage}
              >
                <Text style={styles.aiHelperText}>
                  {isAnalyzingImage ? '✨ Analyzing...' : '✨ AI Helper'}
                </Text>
              </TouchableOpacity>
            )}

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Tags</Text>
              <View style={styles.tagInputRow}>
                <TextInput
                  style={[styles.input, styles.tagInput]}
                  value={tagInput}
                  onChangeText={onTagInputChange}
                  placeholder="Add tag"
                  placeholderTextColor="#999"
                  onSubmitEditing={onAddTag}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={styles.addTagButton}
                  onPress={onAddTag}
                >
                  <Text style={styles.addTagButtonText}>+</Text>
                </TouchableOpacity>
              </View>
              {tags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {tags.map((tag, index) => (
                    <View key={index} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                      <TouchableOpacity onPress={() => onRemoveTag(tag)}>
                        <Text style={styles.tagRemove}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Deletable Date (Optional)</Text>
              <TextInput
                style={styles.input}
                value={deletableDate}
                onChangeText={handleDeletableDateChange}
                placeholder="DD/MM/YY (e.g., 31/10/25)"
                placeholderTextColor="#999"
                keyboardType="numeric"
                maxLength={8}
              />
              <Text style={styles.dateHint}>
                Enter the date when this item can be deleted or is no longer needed
              </Text>
            </View>

            {mode === 'edit' && (
              <View style={styles.inputContainer}>
                <View style={styles.switchRow}>
                  <View style={styles.switchLabelContainer}>
                    <Text style={styles.label}>Retired/Taken</Text>
                    <Text style={styles.switchDescription}>
                      Mark item as retired or taken
                    </Text>
                  </View>
                  <Switch
                    value={retired}
                    onValueChange={onRetiredChange}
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
              onPress={onCancel}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.saveButton]}
              onPress={onSave}
            >
              <Text style={styles.saveButtonText}>
                {mode === 'create' ? 'Save' : 'Update'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* AI Extra Info Modal */}
      <AIExtraInfoModal
        visible={showAIExtraInfoModal}
        onCancel={handleAIExtraInfoCancel}
        onSubmit={handleAIExtraInfoSubmit}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  scrollView: {
    maxHeight: '70%',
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
