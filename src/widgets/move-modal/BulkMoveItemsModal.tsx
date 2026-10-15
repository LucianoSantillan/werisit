import { JSX, useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, Modal, ScrollView, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredSpace, spacesStore$ } from '../../entities/space/spacesStore';
import { itemsStoreHelpers } from '../../entities/item/itemsStore';
import { styles } from './MoveItemModal.styles';
import { getSharedSpaceId, planItemMoves } from './moveHelpers';
import { SpaceTreeRow } from './SpaceTreeRow';
import { useMoveFeedback } from './useMoveFeedback';

export interface BulkMoveItemsModalProps {
  itemIds: string[];
  onClose?: () => void;
}

export function BulkMoveItemsModal({ itemIds, onClose }: BulkMoveItemsModalProps) {
  const { t } = useTranslation();
  const { announceItemsMove } = useMoveFeedback();
  const [visible, setVisible] = useState(false);
  const [expandedSpaces, setExpandedSpaces] = useState<Set<string>>(new Set());

  // Only mark a location as current when every selected item is already there
  const sharedSpaceId = getSharedSpaceId(itemIds, itemsStoreHelpers.getItem);

  // Show modal when itemIds are provided
  useEffect(() => {
    if (itemIds.length > 0) {
      setVisible(true);
    }
  }, [itemIds]);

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
    onClose?.();
  };

  const handleBulkMove = (targetSpaceId: string | null) => {
    if (itemIds.length === 0) return;

    const { moved } = planItemMoves(itemIds, targetSpaceId, itemsStoreHelpers.getItem);

    if (moved.length === 0) {
      Alert.alert(
        t('moveItemModal.alreadyThereTitle'),
        t('bulkMoveItemsModal.alreadyThereMessage', { count: itemIds.length }),
      );
      return;
    }

    moved.forEach(({ id }) => {
      itemsStoreHelpers.updateItem(id, {
        spaceId: targetSpaceId || undefined,
      });
    });

    announceItemsMove(moved, targetSpaceId, itemsStoreHelpers.getItem(moved[0].id)?.name);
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

    const isCurrentSpace = sharedSpaceId === space.id;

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
          onPress={() => handleBulkMove(space.id)}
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
            <Text style={styles.spaceTreeTitle}>{t('bulkMoveItemsModal.title', { count: itemIds.length })}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.spaceTreeCloseButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.spaceTreeScrollView}>
            <SpaceTreeRow
              isHome
              name={t('moveItemModal.home')}
              dimmed={sharedSpaceId === null}
              badges={sharedSpaceId === null ? [t('moveItemModal.current')] : []}
              onPress={() => handleBulkMove(null)}
            />

            {buildSpaceTree().map(space => renderSpaceTreeItem(space, 0))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
