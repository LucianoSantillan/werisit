import { forwardRef, useImperativeHandle, useState } from 'react';
import { Modal, TouchableOpacity, View, Text, StyleSheet, Alert } from 'react-native';
import { spacesStoreHelpers, StoredSpace } from '../../../features/spaces/spacesStore';
import { itemsStoreHelpers, itemsStore$ } from '../../../features/items/itemsStore';

export interface SpaceActionsMenuRef {
  showActions: (space: StoredSpace) => void;
}

interface SpaceActionsMenuProps {
  onEdit: (space: StoredSpace) => void;
  onMove: (space: StoredSpace) => void;
}

export const SpaceActionsMenu = forwardRef<SpaceActionsMenuRef, SpaceActionsMenuProps>(
  function SpaceActionsMenu({ onEdit, onMove }, ref) {
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedSpace, setSelectedSpace] = useState<StoredSpace | null>(null);

    useImperativeHandle(ref, () => ({
      showActions: (space: StoredSpace) => {
        setSelectedSpace(space);
        setModalVisible(true);
      },
    }));

    const handleAction = (action: 'edit' | 'move' | 'delete') => {
      if (!selectedSpace) return;

      setModalVisible(false);

      if (action === 'edit') {
        onEdit(selectedSpace);
      } else if (action === 'move') {
        onMove(selectedSpace);
      } else if (action === 'delete') {
        handleDelete(selectedSpace);
      }

      setSelectedSpace(null);
    };

    const handleDelete = (space: StoredSpace) => {
      // Get items from store
      const items = itemsStore$.items.get();

      // Get count of descendant spaces and items
      const descendantSpaceIds = spacesStoreHelpers.getAllDescendantSpaceIds(space.id);
      const allSpaceIds = [space.id, ...descendantSpaceIds];

      // Count items in this space and all descendant spaces
      const itemsInSpaces = Object.values(items).filter(
        item => !item.deletedAt && item.spaceId && allSpaceIds.includes(item.spaceId)
      );

      const totalSpaces = allSpaceIds.length;
      const totalItems = itemsInSpaces.length;

      let message = `Are you sure you want to delete "${space.name}"?`;
      if (totalSpaces > 1 || totalItems > 0) {
        message += '\n\nThis will also delete:';
        if (totalSpaces > 1) {
          message += `\n• ${totalSpaces - 1} nested space${totalSpaces - 1 === 1 ? '' : 's'}`;
        }
        if (totalItems > 0) {
          message += `\n• ${totalItems} item${totalItems === 1 ? '' : 's'}`;
        }
      }

      Alert.alert(
        'Delete Space',
        message,
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              // Delete the space and all descendant spaces
              allSpaceIds.forEach(spaceId => {
                spacesStoreHelpers.markAsDeleted(spaceId);
              });

              // Delete all items in these spaces
              itemsInSpaces.forEach(item => {
                itemsStoreHelpers.markAsDeleted(item.id);
              });
            },
          },
        ]
      );
    };

    const closeModal = () => {
      setModalVisible(false);
      setSelectedSpace(null);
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
              <Text style={styles.itemActionText}>Edit</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleAction('move')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>📁</Text>
              <Text style={styles.itemActionText}>Move to Space</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={[styles.itemActionButton, styles.itemActionButtonDanger]}
              onPress={() => handleAction('delete')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIconDanger}>🗑</Text>
              <Text style={styles.itemActionTextDanger}>Delete</Text>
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
    backgroundColor: '#fff',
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
    color: '#333',
  },
  itemActionTextDanger: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ff4444',
  },
  itemActionDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
});
