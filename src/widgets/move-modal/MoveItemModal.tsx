import { SpaceIcon } from '../../shared/components/EntityIcons';
import { JSX, useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, Modal, ScrollView, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredItem } from '../../entities/item/itemsStore';
import { StoredSpace, spacesStore$ } from '../../entities/space/spacesStore';
import { itemsStoreHelpers } from '../../entities/item/itemsStore';
import { styles } from './MoveItemModal.styles';

export interface MoveItemModalProps {
  item: StoredItem | null;
}

export function MoveItemModal({ item }: MoveItemModalProps) {
  const { t } = useTranslation();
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
        <TouchableOpacity
          style={[
            styles.spaceTreeItem,
            { paddingLeft: 16 + depth * 20 },
            isCurrentSpace && styles.spaceTreeItemCurrent,
          ]}
          onPress={() => handleMoveItem(space.id)}
        >
          <View style={styles.spaceTreeItemContent}>
            {hasChildren && (
              <TouchableOpacity
                onPress={() => toggleSpaceExpansion(space.id)}
                style={styles.expandButton}
              >
                <Text style={styles.expandIcon}>{isExpanded ? '▼' : '▶'}</Text>
              </TouchableOpacity>
            )}
            {!hasChildren && <View style={styles.expandButtonPlaceholder} />}
            <SpaceIcon style={styles.spaceTreeIcon} />
            <View style={styles.spaceNameContainer}>
              <Text style={[styles.spaceTreeName, isCurrentSpace && styles.spaceTreeNameCurrent]}>
                {space.name}
              </Text>
              <Text style={styles.spaceTreeId}>({space.visibleId})</Text>
            </View>
            {isCurrentSpace && <Text style={styles.currentBadge}>{t('moveItemModal.current')}</Text>}
          </View>
        </TouchableOpacity>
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
            <TouchableOpacity
              style={[
                styles.spaceTreeItem,
                !item?.spaceId && styles.spaceTreeItemCurrent,
              ]}
              onPress={() => handleMoveItem(null)}
            >
              <View style={styles.spaceTreeItemContent}>
                <View style={styles.expandButtonPlaceholder} />
                <Text style={styles.spaceTreeIcon}>🏠</Text>
                <Text style={[styles.spaceTreeName, !item?.spaceId && styles.spaceTreeNameCurrent]}>
                  {t('moveItemModal.home')}
                </Text>
                {!item?.spaceId && <Text style={styles.currentBadge}>{t('moveItemModal.current')}</Text>}
              </View>
            </TouchableOpacity>

            {buildSpaceTree().map(space => renderSpaceTreeItem(space, 0))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
