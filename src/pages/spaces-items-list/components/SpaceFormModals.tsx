import { forwardRef, useImperativeHandle, useCallback } from 'react';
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
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSpaceForm } from '../../../features/spaces/useSpaceForm';
import { spacesStoreHelpers, type StoredSpace } from '../../../entities/space/spacesStore';
import { useSubscription, readTierUsage } from '../../../features/subscription';
import { showTierLimitAlert } from '../../../shared/lib/tier-limit-alert';
import type { WriteIntent } from '../../../shared/lib/tier-limits';
import { styles } from '../SpacesItemsListPage.styles';
import { colors } from '../../../shared/theme/colors';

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
    const { t } = useTranslation();
    const router = useRouter();
    const { isEntitled } = useSubscription();

    const canWrite = useCallback(
      (intent: WriteIntent): boolean => {
        const usage = readTierUsage(isEntitled);
        const allowed = intent === 'create' ? usage.spaces.canCreate : usage.spaces.canEdit;
        if (!allowed) {
          showTierLimitAlert({
            resource: 'spaces',
            intent,
            limit: usage.spaces.limit,
            t,
            onUpgrade: () => router.push('/subscription'),
          });
        }
        return allowed;
      },
      [isEntitled, t, router]
    );

    const spaceForm = useSpaceForm({ currentSpaceId, canWrite });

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
            <Text style={styles.modalTitle}>{t('spaceFormModals.createTitle')}</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.nameLabel')}</Text>
                <TextInput
                  style={styles.input}
                  value={spaceForm.name}
                  onChangeText={spaceForm.setName}
                  placeholder={t('spaceFormModals.namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.imageLabel')}</Text>
                {spaceForm.imageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ {t('spaceFormModals.clearImage')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ {t('spaceFormModals.addImage')}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.statusImageLabel')}</Text>
                <Text style={styles.labelSubtext}>{t('spaceFormModals.statusImageHint')}</Text>
                {spaceForm.statusImageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.statusImageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearStatusImage}
                    >
                      <Text style={styles.clearImageText}>✕ {t('spaceFormModals.clearStatusImage')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickStatusImage}
                  >
                    <Text style={styles.photoButtonText}>+ {t('spaceFormModals.addStatusImage')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={spaceForm.handleCancel}
              >
                <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={spaceForm.handleSave}
              >
                <Text style={styles.saveButtonText}>{t('spaceFormModals.create')}</Text>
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
            <Text style={styles.modalTitle}>{t('spaceFormModals.editTitle')}</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.nameLabel')}</Text>
                <TextInput
                  style={styles.input}
                  value={spaceForm.name}
                  onChangeText={spaceForm.setName}
                  placeholder={t('spaceFormModals.namePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.imageLabel')}</Text>
                {spaceForm.imageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ {t('spaceFormModals.clearImage')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ {t('spaceFormModals.addImage')}</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>{t('spaceFormModals.statusImageLabel')}</Text>
                <Text style={styles.labelSubtext}>{t('spaceFormModals.statusImageHint')}</Text>
                {spaceForm.statusImageUrl ? (
                  <View>
                    <Image source={{ uri: spaceForm.statusImageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={spaceForm.clearStatusImage}
                    >
                      <Text style={styles.clearImageText}>✕ {t('spaceFormModals.clearStatusImage')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={spaceForm.handlePickStatusImage}
                  >
                    <Text style={styles.photoButtonText}>+ {t('spaceFormModals.addStatusImage')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={spaceForm.handleEditCancel}
              >
                <Text style={styles.cancelButtonText}>{t('common.cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={spaceForm.handleUpdate}
              >
                <Text style={styles.saveButtonText}>{t('itemForm.update')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
});

