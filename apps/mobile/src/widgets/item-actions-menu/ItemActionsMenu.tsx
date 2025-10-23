import { Modal, TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { StoredItem } from '../../features/items/itemsStore';

interface ItemActionsMenuProps {
  visible: boolean;
  item: StoredItem | null;
  onClose: () => void;
  onEdit: () => void;
  onMove: () => void;
  onToggleRetired: () => void;
  onDelete: () => void;
}

export function ItemActionsMenu({
  visible,
  item,
  onClose,
  onEdit,
  onMove,
  onToggleRetired,
  onDelete,
}: ItemActionsMenuProps) {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.itemActionsOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.itemActionsMenu}>
          <TouchableOpacity
            style={styles.itemActionButton}
            onPress={onEdit}
            activeOpacity={0.7}
          >
            <Text style={styles.itemActionIcon}>✎</Text>
            <Text style={styles.itemActionText}>Edit</Text>
          </TouchableOpacity>

          <View style={styles.itemActionDivider} />

          <TouchableOpacity
            style={styles.itemActionButton}
            onPress={onMove}
            activeOpacity={0.7}
          >
            <Text style={styles.itemActionIcon}>📁</Text>
            <Text style={styles.itemActionText}>Move to Space</Text>
          </TouchableOpacity>

          <View style={styles.itemActionDivider} />

          <TouchableOpacity
            style={styles.itemActionButton}
            onPress={onToggleRetired}
            activeOpacity={0.7}
          >
            <Text style={styles.itemActionIcon}>{item?.retired ? '↩' : '📤'}</Text>
            <Text style={styles.itemActionText}>
              {item?.retired ? 'Mark as Active' : 'Mark as Retired'}
            </Text>
          </TouchableOpacity>

          <View style={styles.itemActionDivider} />

          <TouchableOpacity
            style={[styles.itemActionButton, styles.itemActionButtonDanger]}
            onPress={onDelete}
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
