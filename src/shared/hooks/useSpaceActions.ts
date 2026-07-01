import { useState } from 'react';
import { Alert } from 'react-native';
import { spacesStoreHelpers, StoredSpace } from '../../features/spaces/spacesStore';
import { itemsStoreHelpers } from '../../features/items/itemsStore';

export interface UseSpaceActionsProps {
  onEdit: (space: StoredSpace) => void;
  onMove: (space: StoredSpace) => void;
  items: Record<string, any>;
  spaces: Record<string, StoredSpace>;
}

export function useSpaceActions({ onEdit, onMove, items, spaces }: UseSpaceActionsProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState<StoredSpace | null>(null);

  const handleLongPress = (space: StoredSpace) => {
    setSelectedSpace(space);
    setModalVisible(true);
  };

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

  return {
    modalVisible,
    selectedSpace,
    handleLongPress,
    handleAction,
    closeModal,
  };
}
