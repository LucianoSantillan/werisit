import { JSX, useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, Modal, ScrollView, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredItem } from '../../entities/item/itemsStore';
import { StoredSpace, spacesStore$ } from '../../entities/space/spacesStore';
import { itemsStoreHelpers } from '../../entities/item/itemsStore';
import { styles } from './MoveItemModal.styles';
import { SpaceTreeRow } from './SpaceTreeRow';
import { useMoveFeedback } from './useMoveFeedback';

export interface MoveItemModalProps {
  item: StoredItem | null;
}

export function MoveItemModal({ item }: MoveItemModalProps) {
  const { t } = useTranslation();
  const { announceItemsMove } = useMoveFeedback();
  const [visible, setVisible] = useState(false);
  const [expandedSpaces, setExpandedSpaces] = useState<Set<string>>(new Set());

  // Show modal when item is set
  useEffect(() => {
    if (item) {
      setVisible(true);
    }
  }, [item]);

  const toggleSpaceExpansion = (spaceId: string) => {
    setExpandedSpaces(prev => {
      const newSet = new Set(prev);
      if (newSet.has(spaceId)) {
        newSet.delete(spaceId);
      } else {
        newSet.add(spaceId);
      }
      return newSet;
    });
  };

  const handleClose = () => {
    setVisible(false);
    setExpandedSpaces(new Set());
  };

  const handleMoveItem = (targetSpaceId: string | null) => {
    if (!item) return;

    // Check if trying to move to current location
    const currentSpaceId = item.spaceId || null;
    if (currentSpaceId === targetSpaceId) {
      Alert.alert(t('moveItemModal.alreadyThereTitle'), t('moveItemModal.alreadyThereMessage'));
      return;
    }

    itemsStoreHelpers.updateItem(item.id, {
      spaceId: targetSpaceId || undefined,
    });
    announceItemsMove([{ id: item.id, previousSpaceId: currentSpaceId }], targetSpaceId, item.name);

    handleClose();
  };

  const buildSpaceTree = () => {
    // Get spaces from store
    const spaces = spacesStore$.spaces.get();

    // Get root spaces (no parent)
    const rootSpaces = Object.values(spaces).filter(
      space => !space.deletedAt && !space.parentSpaceId
    );

    return rootSpaces;
  };

  const getChildSpaces = (parentId: string): StoredSpace[] => {
    // Get spaces from store
    const spaces = spacesStore$.spaces.get();

    return Object.values(spaces).filter(
      space => !space.deletedAt && space.parentSpaceId === parentId
    );
  };

  const renderSpaceTreeItem = (space: StoredSpace, depth: number = 0): JSX.Element => {
    const childSpaces = getChildSpaces(space.id);
    const hasChildren = childSpaces.length > 0;
    const isExpanded = expandedSpaces.has(space.id);
    const isCurrentSpace = item?.spaceId === space.id;

    return (
      <View key={space.id}>
        <SpaceTreeRow
          name={space.name}
          visibleId={space.visibleId}
          imageUri={space.image?.localUri}
          depth={depth}
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          dimmed={isCurrentSpace}
          badges={isCurrentSpace ? [t('moveItemModal.current')] : []}
          onPress={() => handleMoveItem(space.id)}
          onToggle={() => toggleSpaceExpansion(space.id)}
        />
        {hasChildren && isExpanded && (
          <View>
            {childSpaces.map(childSpace => renderSpaceTreeItem(childSpace, depth + 1))}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.spaceTreeModal}>
          <View style={styles.spaceTreeHeader}>
            <Text style={styles.spaceTreeTitle}>{t('spacesItemsList.moveToSpace')}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.spaceTreeCloseButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.spaceTreeScrollView}>
            <SpaceTreeRow
              isHome
              name={t('moveItemModal.home')}
              dimmed={!item?.spaceId}
              badges={!item?.spaceId ? [t('moveItemModal.current')] : []}
              onPress={() => handleMoveItem(null)}
            />

            {buildSpaceTree().map(space => renderSpaceTreeItem(space, 0))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
