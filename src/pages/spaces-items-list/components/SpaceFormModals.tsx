import { forwardRef, useImperativeHandle } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useSpaceForm } from '../../../shared/hooks/useSpaceForm';
import { spacesStoreHelpers, type StoredSpace } from '../../../features/spaces/spacesStore';
import { styles } from '../SpacesItemsListPage.styles';

export interface SpaceFormModalsRef {
  openCreateModal: () => void;
  openEditModal: (space: StoredSpace) => void;
  openEditModalForSpaceId: (spaceId: string) => void;
}

export interface SpaceFormModalsProps {
  currentSpaceId: string | null;
}

export const SpaceFormModals = forwardRef<SpaceFormModalsRef, SpaceFormModalsProps>(
  function SpaceFormModals({ currentSpaceId }, ref) {
    const spaceForm = useSpaceForm({ currentSpaceId });

    useImperativeHandle(ref, () => ({
      openCreateModal: spaceForm.openCreateModal,
      openEditModal: spaceForm.openEditModal,
      openEditModalForSpaceId: (spaceId: string) => {
        const space = spacesStoreHelpers.getSpace(spaceId);
        if (space) {
          spaceForm.openEditModal(space);
        }
      },
    }));
  return (
    <>
      {/* Create Space Modal */}
      <Modal
        visible={spaceForm.modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Space</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={spaceForm.name}
                  onChangeText={spaceForm.setName}
                  placeholder="Enter space name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Image (Optional)</Text>
                {spaceForm.imageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Image</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Status Image (Optional)</Text>
                <Text style={styles.labelSubtext}>Shows how full the space is</Text>
                {spaceForm.statusImageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.statusImageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearStatusImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Status Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickStatusImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Status Image</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={spaceForm.handleCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={spaceForm.handleSave}
              >
                <Text style={styles.saveButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Space Modal */}
      <Modal
        visible={spaceForm.editModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Space</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={spaceForm.name}
                  onChangeText={spaceForm.setName}
                  placeholder="Enter space name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Image (Optional)</Text>
                {spaceForm.imageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Image</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Status Image (Optional)</Text>
                <Text style={styles.labelSubtext}>Shows how full the space is</Text>
                {spaceForm.statusImageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.statusImageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearStatusImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Status Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickStatusImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Status Image</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={spaceForm.handleEditCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={spaceForm.handleUpdate}
              >
                <Text style={styles.saveButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
});

