import { SpaceIcon } from '../../shared/components/EntityIcons';
import { useState, useRef, useEffect, useCallback } from 'react';
import { View, TouchableOpacity, Text, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { observer } from '@legendapp/state/react';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import { StoredItem, itemsStoreHelpers } from '../../entities/item/itemsStore';
import { StoredSpace } from '../../entities/space/spacesStore';
import { searchItemsWithAI } from '../../features/ai-analysis/aiSearch';
import { ItemActionsMenu, type ItemActionsMenuRef } from '../../widgets/item-actions-menu';
import { MoveItemModal, MoveSpaceModal, BulkMoveItemsModal } from '../../widgets/move-modal';
import { useItemFiltersAndOrdering } from '../../features/spaces-items-list/useItemFiltersAndOrdering';
import type { FilterType, OrderType, FilterScope } from '../../features/spaces-items-list/useItemFiltersAndOrdering';
import { useRecentItems } from '../../features/spaces-items-list/useRecentItems';
import { useAlert } from '../../shared/contexts/AlertContext';
import { mapAIErrorReason } from '../../shared/lib/ai-error-mapping';
import { SpaceFormModals, type SpaceFormModalsRef, FilterBar, NavigationSection, type NavigationSectionRef, FullScreenImageHandler, type FullScreenImageHandlerRef, SpaceActionsMenu, type SpaceActionsMenuRef, SpacesItemsList, AddMenu } from './components';
import { listLayout$, setListLayout } from '../../shared/lib/list-layout';
import { UserSidebar } from '../../widgets/user-sidebar';
import { BalanceIndicator } from '../../widgets/balance-indicator';
import { styles } from './SpacesItemsListPage.styles';

const SpacesItemsListPage = observer(function SpacesItemsListPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { showAlert, getQueuedAlert, clearQueuedAlert } = useAlert();
  const navigationRef = useRef<NavigationSectionRef>(null);
  const fullScreenImageRef = useRef<FullScreenImageHandlerRef>(null);
  const spaceFormRef = useRef<SpaceFormModalsRef>(null);
  const spaceActionsMenuRef = useRef<SpaceActionsMenuRef>(null);
  const itemActionsMenuRef = useRef<ItemActionsMenuRef>(null);
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [itemToMove, setItemToMove] = useState<StoredItem | null>(null);
  const [spaceToMove, setSpaceToMove] = useState<StoredSpace | null>(null);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [orderType, setOrderType] = useState<OrderType>('none');
  const [filterScope, setFilterScope] = useState<FilterScope>('current');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkMoveItemIds, setBulkMoveItemIds] = useState<string[]>([]);
  const [aiMatchedIds, setAiMatchedIds] = useState<string[] | null>(null);
  const [isAISearching, setIsAISearching] = useState(false);
  const [addMenuVisible, setAddMenuVisible] = useState(false);
  const listLayout = listLayout$.get();

  // Determine if we should show search (shown for 'all' and 'retired' filters)
  const showSearch = filterType === 'all' || filterType === 'retired';

  // Clear AI results when search query changes
  useEffect(() => {
    setAiMatchedIds(null);
  }, [searchQuery]);

  // Start selection mode from a long-press on an item
  const startSelection = (itemId: string) => {
    setSelectionMode(true);
    setSelectedItemIds(new Set([itemId]));
  };

  // Toggle item selection; auto-exits selection mode once nothing is selected
  const toggleItemSelection = (itemId: string) => {
    setSelectedItemIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      if (newSet.size === 0) {
        setSelectionMode(false);
      }
      return newSet;
    });
  };

  // Handle bulk move
  const handleBulkMove = () => {
    if (selectedItemIds.size === 0) return;
    setBulkMoveItemIds(Array.from(selectedItemIds));
  };

  // Handle bulk move completion
  const handleBulkMoveComplete = () => {
    setBulkMoveItemIds([]);
    setSelectedItemIds(new Set());
    setSelectionMode(false);
  };

  // Handle bulk delete
  const handleBulkDelete = () => {
    if (selectedItemIds.size === 0) return;
    const count = selectedItemIds.size;
    Alert.alert(
      t('spacesItemsList.deleteItemsTitle'),
      t('spacesItemsList.deleteItemsMessage', { count }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            selectedItemIds.forEach((id) => itemsStoreHelpers.markAsDeleted(id));
            setSelectedItemIds(new Set());
            setSelectionMode(false);
          },
        },
      ]
    );
  };

  // Handle AI search
  const handleAISearch = useCallback(async () => {
    if (!searchQuery.trim() || isAISearching) return;
    setIsAISearching(true);
    try {
      const allItems = itemsStoreHelpers.getAllItems().filter((item) => !item.deletedAt);
      const searchableItems = allItems.map((item) => ({
        id: item.id,
        name: item.name,
        tags: item.tags || [],
      }));
      const { ids } = await searchItemsWithAI(searchQuery, searchableItems);
      setAiMatchedIds(ids);
    } catch (error) {
      const reason = (error as { details?: { reason?: string } } | null)?.details?.reason;
      if (reason === 'BALANCE_EXHAUSTED') {
        Alert.alert(
          t('itemForm.noActionsTitle'),
          t('itemForm.noActionsMessage'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('itemForm.buyActions'), onPress: () => router.push('/subscription') },
          ]
        );
      } else {
        Alert.alert(
          t('spacesItemsList.aiSearchErrorTitle'),
          mapAIErrorReason(reason, 'search') ??
            (error instanceof Error ? error.message : t('spacesItemsList.aiSearchErrorMessage'))
        );
      }
    } finally {
      setIsAISearching(false);
    }
  }, [searchQuery, isAISearching]);

  // Show queued alert when page is focused
  useFocusEffect(() => {
    const queuedAlert = getQueuedAlert();
    if (queuedAlert && queuedAlert.data?.spaceId) {
      const spaceId = queuedAlert.data.spaceId;

      // Clear the queued alert
      clearQueuedAlert();

      // Show the alert with the action to open space edit modal
      showAlert({
        message: queuedAlert.message,
        actionText: queuedAlert.actionText,
        onAction: () => {
          // Open the space edit modal
          spaceFormRef.current?.openEditModalForSpaceId(spaceId);
        },
      });
    }
  });

  // Use filters and ordering hook (includes search and hierarchical navigation)
  const { filteredAndOrderedData } = useItemFiltersAndOrdering({
    searchQuery: searchQuery || '',
    currentSpaceId,
    filterType,
    orderType,
    filterScope,
    aiMatchedIds,
  });

  // "Recently added" only makes sense on the plain root view
  const recentItems = useRecentItems(
    currentSpaceId === null && !searchQuery.trim() && !aiMatchedIds && filterType === 'all' && !selectionMode
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar - balance indicator + user sidebar trigger */}
      <View style={styles.topBar}>
        <BalanceIndicator />
        <UserSidebar />
      </View>

      {/* Navigation Section - handles breadcrumbs and search */}
      <NavigationSection
        ref={navigationRef}
        onSpaceChange={setCurrentSpaceId}
        onSearchQueryChange={setSearchQuery}
        showSearch={showSearch}
        filterType={filterType}
        filterScope={filterScope}
        onAISearch={handleAISearch}
        isAISearching={isAISearching}
      />

      {/* Filter Bar */}
      <FilterBar
        filterType={filterType}
        orderType={orderType}
        filterScope={filterScope}
        onFilterChange={(filter: FilterType) => {
    setFilterType(filter);
    // Clear search when changing filter
    if (filter !== 'all') {
      setSearchQuery('');
    }
    // Reset scope to 'current' when switching to 'all'
    if (filter === 'all') {
      setFilterScope('current');
    }
  }}
        onOrderChange={(order: OrderType) => {
    setOrderType(order);
  }}
        onScopeChange={setFilterScope}
        layout={listLayout}
        onLayoutChange={setListLayout}
      />

      {/* Selection Mode Header */}
      {selectionMode && selectedItemIds.size > 0 && (
        <View style={styles.selectionHeader}>
          <Text style={styles.selectedCount}>{t('spacesItemsList.selectedCount', { count: selectedItemIds.size })}</Text>
        </View>
      )}

      {/* Bulk Actions Menu - shown when items are selected */}
      {selectionMode && selectedItemIds.size > 0 && (
        <View style={styles.bulkActionsContainer}>
          <TouchableOpacity
            style={styles.bulkActionButton}
            onPress={handleBulkMove}
          >
            <SpaceIcon style={styles.bulkActionIcon} />
            <Text style={styles.bulkActionText}>{t('spacesItemsList.moveToSpace')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.bulkActionButton, styles.bulkActionButtonDanger]}
            onPress={handleBulkDelete}
          >
            <Text style={styles.bulkActionIcon}>🗑️</Text>
            <Text style={styles.bulkActionText}>{t('common.delete')}</Text>
          </TouchableOpacity>
        </View>
      )}

      <SpacesItemsList
        data={filteredAndOrderedData}
        layout={listLayout}
        searchQuery={searchQuery}
        filterType={filterType}
        filterScope={filterScope}
        navigationRef={navigationRef}
        fullScreenImageRef={fullScreenImageRef}
        spaceActionsMenuRef={spaceActionsMenuRef}
        itemActionsMenuRef={itemActionsMenuRef}
        selectionMode={selectionMode}
        selectedItemIds={selectedItemIds}
        onToggleItemSelection={toggleItemSelection}
        onStartSelection={startSelection}
        recentItems={recentItems}
      />

      {/* Floating Add Button - opens menu to choose between item and space */}
      <View style={[styles.floatingButtonContainer, { bottom: 20 + insets.bottom }]}>
        <TouchableOpacity
          style={styles.floatingButton}
          onPress={() => setAddMenuVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Add Menu */}
      <AddMenu
        visible={addMenuVisible}
        onClose={() => setAddMenuVisible(false)}
        onCreateSpace={() => {
          setAddMenuVisible(false);
          spaceFormRef.current?.openCreateModal();
        }}
        onCreateItem={() => {
          setAddMenuVisible(false);
          router.push({
            pathname: '/item-form',
            params: { spaceId: currentSpaceId || '', mode: 'create' },
          });
        }}
      />

      {/* Space Form Modals */}
      <SpaceFormModals
        ref={spaceFormRef}
        currentSpaceId={currentSpaceId}
      />

      {/* Full Screen Image Modal */}
      <FullScreenImageHandler ref={fullScreenImageRef} />

      {/* Item Actions Menu */}
      <ItemActionsMenu
        ref={itemActionsMenuRef}
        onEdit={(item: StoredItem) => {
          router.push({
            pathname: '/item-form',
            params: { itemId: item.id, mode: 'edit' },
          });
        }}
        onMove={(item) => setItemToMove(item)}
      />

      {/* Space Actions Menu */}
      <SpaceActionsMenu
        ref={spaceActionsMenuRef}
        onEdit={(space) => spaceFormRef.current?.openEditModal(space)}
        onMove={(space) => setSpaceToMove(space)}
      />

      {/* Move Item Modal */}
      <MoveItemModal
        item={itemToMove}
      />

      {/* Move Space Modal */}
      <MoveSpaceModal
        space={spaceToMove}
      />

      {/* Bulk Move Items Modal */}
      <BulkMoveItemsModal
        itemIds={bulkMoveItemIds}
        onClose={handleBulkMoveComplete}
      />
    </SafeAreaView>
  );
});

export default SpacesItemsListPage;
