import React from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredSpace } from '../../features/spaces/spacesStore';

interface LocationLevel {
  space: StoredSpace;
  isFinal: boolean;
}

interface LocationHierarchyModalProps {
  visible: boolean;
  onClose: () => void;
  locationPath: LocationLevel[];
  itemName: string;
}

export function LocationHierarchyModal({
  visible,
  onClose,
  locationPath,
  itemName,
}: LocationHierarchyModalProps) {
  const { t } = useTranslation();
  const screenWidth = Dimensions.get('window').width;
  const imageWidth = screenWidth * 0.65; // 65% of screen width
  const imageHeight = 200;
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('locationHierarchyModal.titlePrefix', { itemName })}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
          >
            {locationPath.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>{t('locationHierarchyModal.noLocationAssigned')}</Text>
              </View>
            ) : (
              locationPath.map((level, index) => (
                <View
                  key={level.space.id}
                  style={[
                    styles.locationLevel,
                    level.isFinal && styles.locationLevelFinal,
                  ]}
                >
                  <View style={styles.levelHeader}>
                    <Text style={styles.levelNumber}>{t('locationHierarchyModal.levelLabel', { number: index + 1 })}</Text>
                    {level.isFinal && (
                      <View style={styles.finalBadge}>
                        <Text style={styles.finalBadgeText}>{t('locationHierarchyModal.finalLocationBadge')}</Text>
                      </View>
                    )}
                  </View>

                  {level.space.image ? (
                    <Image
                      source={{ uri: level.space.image.localUri }}
                      style={[styles.locationImage, { width: imageWidth, height: imageHeight }]}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.placeholderContainer, { width: imageWidth }]}>
                      <Text style={styles.placeholderIcon}>📦</Text>
                      <Text style={styles.placeholderText}>{t('locationHierarchyModal.noImage')}</Text>
                    </View>
                  )}

                  <View style={styles.locationInfo}>
                    <Text
                      style={[
                        styles.locationName,
                        level.isFinal && styles.locationNameFinal,
                      ]}
                    >
                      {level.space.name}
                    </Text>
                    {level.space.visibleId && (
                      <Text style={styles.locationId}>{t('locationHierarchyModal.idLabel', { id: level.space.visibleId })}</Text>
                    )}
                  </View>

                  {index < locationPath.length - 1 && (
                    <View style={styles.arrowContainer}>
                      <Text style={styles.arrowIcon}>↓</Text>
                      <Text style={styles.arrowText}>{t('locationHierarchyModal.contains')}</Text>
                    </View>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '90%',
    height: '85%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f8f8f8',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    paddingRight: 8,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#666',
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    padding: 16,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    fontStyle: 'italic',
  },
  locationLevel: {
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  locationLevelFinal: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
    borderWidth: 2,
  },
  levelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  levelNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  finalBadge: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  finalBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  locationImage: {
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'center',
    backgroundColor: '#e0e0e0',
  },
  placeholderContainer: {
    height: 200,
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'center',
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  placeholderIcon: {
    fontSize: 48,
    marginBottom: 8,
    opacity: 0.5,
  },
  placeholderText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  locationInfo: {
    alignItems: 'center',
  },
  locationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  locationNameFinal: {
    fontSize: 18,
    color: '#2196F3',
  },
  locationId: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  arrowContainer: {
    alignItems: 'center',
    marginTop: 12,
  },
  arrowIcon: {
    fontSize: 24,
    color: '#2196F3',
  },
  arrowText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});
