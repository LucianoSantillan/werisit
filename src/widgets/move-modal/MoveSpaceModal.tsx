import { JSX, useState, useEffect } from 'react';
import { View, TouchableOpacity, Text, Modal, ScrollView, Alert } from 'react-native';
import { useTranslation } from 'react-i18next';
import { spacesStoreHelpers, StoredSpace, spacesStore$ } from '../../entities/space/spacesStore';
import { styles } from './MoveItemModal.styles';
import { SpaceTreeRow } from './SpaceTreeRow';
import { useMoveFeedback } from './useMoveFeedback';

export interface MoveSpaceModalProps {
  space: StoredSpace | null;
}

export function MoveSpaceModal({ space }: MoveSpaceModalProps) {
  const { t } = useTranslation();
  const { announceSpaceMove } = useMoveFeedback();
  const [visible, setVisible] = useState(false);
  const [expandedSpaces, setExpandedSpaces] = useState<Set<string>>(new Set());

  // Show modal when space is set
  useEffect(() => {
    if (space) {
      setVisible(true);
    }
  }, [space]);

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

  const isDescendantOf = (childId: string, potentialAncestorId: string): boolean => {
    // Get spaces from store
    const spaces = spacesStore$.spaces.get();

    let currentId: string | undefined = childId;

    while (currentId) {
      if (currentId === potentialAncestorId) {
        return true;
      }
      currentId = spaces[currentId]?.parentSpaceId;
    }

    return false;
  };

  const handleClose = () => {
    setVisible(false);
    setExpandedSpaces(new Set());
  };

  const handleMoveSpace = (targetSpaceId: string | null) => {
    if (!space) return;

    // Check if trying to move to current location
    const currentParentId = space.parentSpaceId || null;
    if (currentParentId === targetSpaceId) {
      Alert.alert(t('moveItemModal.alreadyThereTitle'), t('moveSpaceModal.alreadyThereMessage'));
      return;
    }

    // Prevent moving a space into itself
    if (targetSpaceId === space.id) {
      Alert.alert(t('moveSpaceModal.invalidMoveTitle'), t('moveSpaceModal.cannotMoveIntoItselfMessage'));
      return;
    }

    // Prevent moving a space into one of its descendants (circular reference)
    if (targetSpaceId && isDescendantOf(targetSpaceId, space.id)) {
      Alert.alert(t('moveSpaceModal.invalidMoveTitle'), t('moveSpaceModal.cannotMoveIntoChildMessage'));
      return;
    }

    spacesStoreHelpers.updateSpace(space.id, {
      parentSpaceId: targetSpaceId || undefined,
    });
    announceSpaceMove(space, currentParentId, targetSpaceId);

    handleClose();
  };

  const buildSpaceTree = () => {
    // Get spaces from store
    const spaces = spacesStore$.spaces.get();

    // Get root spaces (no parent)
    const rootSpaces = Object.values(spaces).filter(
      s => !s.deletedAt && !s.parentSpaceId
    );

    return rootSpaces;
  };

  const getChildSpaces = (parentId: string): StoredSpace[] => {
    // Get spaces from store
    const spaces = spacesStore$.spaces.get();

    return Object.values(spaces).filter(
      s => !s.deletedAt && s.parentSpaceId === parentId
    );
  };

  const renderSpaceTreeItem = (spaceItem: StoredSpace, depth: number = 0): JSX.Element => {
    const childSpaces = getChildSpaces(spaceItem.id);
    const hasChildren = childSpaces.length > 0;
    const isExpanded = expandedSpaces.has(spaceItem.id);

    const isCurrentSpace = space?.parentSpaceId === spaceItem.id;
    const isSpaceBeingMoved = space?.id === spaceItem.id;
    const isDescendant = space ? isDescendantOf(spaceItem.id, space.id) : false;

    const showAsCurrent = isCurrentSpace;
    const showAsInvalid = isSpaceBeingMoved || isDescendant;

    const badges: string[] = [];
    if (isCurrentSpace) badges.push(t('moveItemModal.current'));
    if (isSpaceBeingMoved) badges.push(t('moveSpaceModal.thisSpace'));
    if (isDescendant) badges.push(t('moveSpaceModal.child'));

    return (
      <View key={spaceItem.id}>
        <SpaceTreeRow
          name={spaceItem.name}
          visibleId={spaceItem.visibleId}
          imageUri={spaceItem.image?.localUri}
          depth={depth}
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          dimmed={showAsCurrent || showAsInvalid}
          badges={badges}
          onPress={() => handleMoveSpace(spaceItem.id)}
          onToggle={() => toggleSpaceExpansion(spaceItem.id)}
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
            <Text style={styles.spaceTreeTitle}>{t('moveSpaceModal.title')}</Text>
            <TouchableOpacity onPress={handleClose}>
              <Text style={styles.spaceTreeCloseButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.spaceTreeScrollView}>
            <SpaceTreeRow
              isHome
              name={t('moveItemModal.home')}
              dimmed={!space?.parentSpaceId}
              badges={!space?.parentSpaceId ? [t('moveItemModal.current')] : []}
              onPress={() => handleMoveSpace(null)}
            />

            {buildSpaceTree().map(spaceItem => renderSpaceTreeItem(spaceItem, 0))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
