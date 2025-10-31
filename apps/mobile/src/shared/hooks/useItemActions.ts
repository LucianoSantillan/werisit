import { useState } from 'react';
import { Alert } from 'react-native';
import { itemsStoreHelpers, StoredItem } from '../../features/items/itemsStore';

export interface UseItemActionsProps {
  onEdit: (item: StoredItem) => void;
  onMove: (item: StoredItem) => void;
}

export function useItemActions({ onEdit, onMove }: UseItemActionsProps) {
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StoredItem | null>(null);

  const handleLongPress = (item: StoredItem) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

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
      'Delete Item',
      `Are you sure you want to delete "${item.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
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

  return {
    modalVisible,
    selectedItem,
    handleLongPress,
    handleAction,
    closeModal,
  };
}
