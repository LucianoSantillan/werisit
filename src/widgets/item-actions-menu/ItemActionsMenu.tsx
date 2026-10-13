import { SpaceIcon } from '../../shared/components/EntityIcons';
import { forwardRef, useImperativeHandle, useState } from 'react';
import { Modal, TouchableOpacity, View, Text, StyleSheet, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredItem, itemsStoreHelpers } from '../../entities/item/itemsStore';
import { colors } from '../../shared/theme/colors';

export interface ItemActionsMenuRef {
  showActions: (item: StoredItem) => void;
}

interface ItemActionsMenuProps {
  onEdit: (item: StoredItem) => void;
  onMove: (item: StoredItem) => void;
}

export const ItemActionsMenu = forwardRef<ItemActionsMenuRef, ItemActionsMenuProps>(
  function ItemActionsMenu({ onEdit, onMove }, ref) {
    const { t } = useTranslation();
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedItem, setSelectedItem] = useState<StoredItem | null>(null);

    useImperativeHandle(ref, () => ({
      showActions: (item: StoredItem) => {
        setSelectedItem(item);
        setModalVisible(true);
      },
    }));

    const handleAction = (action: 'edit' | 'move' | 'retire' | 'delete') => {
      if (!selectedItem) return;

      setModalVisible(false);

      if (action === 'edit') {
        onEdit(selectedItem);
      } else if (action === 'move') {
        onMove(selectedItem);
      } else if (action === 'retire') {
        itemsStoreHelpers.toggleRetired(selectedItem.id);
      } else if (action === 'delete') {
        handleDelete(selectedItem);
      }

      setSelectedItem(null);
    };

    const handleDelete = (item: StoredItem) => {
      Alert.alert(
        t('itemActionsMenu.deleteTitle'),
        t('itemActionsMenu.deleteConfirmMessage', { name: item.name }),
        [
          {
            text: t('common.cancel'),
            style: 'cancel',
          },
          {
            text: t('common.delete'),
            style: 'destructive',
            onPress: () => {
              itemsStoreHelpers.markAsDeleted(item.id);
            },
          },
        ]
      );
    };

    const closeModal = () => {
      setModalVisible(false);
      setSelectedItem(null);
    };
    return (
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.itemActionsOverlay}
          activeOpacity={1}
          onPress={closeModal}
        >
          <View style={styles.itemActionsMenu}>
            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleAction('edit')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>✎</Text>
              <Text style={styles.itemActionText}>{t('spaceActionsMenu.edit')}</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleAction('move')}
              activeOpacity={0.7}
            >
              <SpaceIcon style={styles.itemActionIcon} />
              <Text style={styles.itemActionText}>{t('spacesItemsList.moveToSpace')}</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleAction('retire')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>{selectedItem?.retired ? '↩' : '📤'}</Text>
              <Text style={styles.itemActionText}>
                {selectedItem?.retired ? t('itemActionsMenu.markAsActive') : t('itemActionsMenu.markAsRetired')}
              </Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={[styles.itemActionButton, styles.itemActionButtonDanger]}
              onPress={() => handleAction('delete')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIconDanger}>🗑</Text>
              <Text style={styles.itemActionTextDanger}>{t('common.delete')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    );
  }
);

const styles = StyleSheet.create({
  itemActionsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  itemActionsMenu: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    minWidth: 200,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  itemActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
  },
  itemActionButtonDanger: {
    // No special background, just text color change
  },
  itemActionIcon: {
    fontSize: 20,
  },
  itemActionIconDanger: {
    fontSize: 20,
  },
  itemActionText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  itemActionTextDanger: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.danger,
  },
  itemActionDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
