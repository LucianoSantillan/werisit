import { useState, useRef } from 'react';
import { View, TouchableOpacity, Text, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { observer } from '@legendapp/state/react';
import { useRouter } from 'expo-router';
import { itemsStore$, StoredItem } from '../../features/items/itemsStore';
import { spacesStore$, StoredSpace } from '../../features/spaces/spacesStore';
import { ItemCard } from '../../widgets/item-card';
import { SpaceCard } from '../../widgets/space-card';
import { ItemActionsMenu } from '../../widgets/item-actions-menu';
import { SpaceActionsMenu } from '../../widgets/space-actions-menu';
import { MoveItemModal, MoveSpaceModal } from '../../widgets/move-modal';
import { useSpacesItemsFilter, useItemFiltersAndOrdering } from '../../shared/hooks';
import { useItemActions, useSpaceActions } from '../../shared/hooks';
import type { FilterType, OrderType } from '../../shared/hooks';
import { SpaceFormModals, type SpaceFormModalsRef, FilterBar, NavigationSection, type NavigationSectionRef, FullScreenImageHandler, type FullScreenImageHandlerRef } from './components';
import { styles } from './SpacesItemsListPage.styles';

const SpacesItemsListPage = observer(function SpacesItemsListPage() {
  const router = useRouter();
  const navigationRef = useRef<NavigationSectionRef>(null);
  const fullScreenImageRef = useRef<FullScreenImageHandlerRef>(null);
  const spaceFormRef = useRef<SpaceFormModalsRef>(null);
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [itemToMove, setItemToMove] = useState<StoredItem | null>(null);
  const [spaceToMove, setSpaceToMove] = useState<StoredSpace | null>(null);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [orderType, setOrderType] = useState<OrderType>('none');

  // Get items and spaces from Legend store reactively
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  // Determine if we should show search (not shown when filter is active)
  const showSearch = filterType === 'all';

  // Handle navigation changes from NavigationSection
  const handleNavigate = (spaceId: string | null, _searching: boolean, query: string) => {
    setCurrentSpaceId(spaceId);
    setSearchQuery(query);
  };

  // Use filter hook for search and hierarchical navigation
  const { combinedData } = useSpacesItemsFilter({
    searchQuery: showSearch ? searchQuery : '',
    currentSpaceId,
    items,
    spaces,
  });

  // Use filters and ordering hook
  const { filteredAndOrderedData } = useItemFiltersAndOrdering({
    combinedData,
    filterType,
    orderType,
  });

  // Use item actions hook
  const itemActions = useItemActions({
    onEdit: (item: StoredItem) => {
      router.push({
        pathname: '/item-form',
        params: { itemId: item.id, mode: 'edit' },
      });
    },
    onMove: (item) => {
      setItemToMove(item);
    },
  });

  // Use space actions hook
  const spaceActions = useSpaceActions({
    onEdit: (space) => spaceFormRef.current?.openEditModal(space),
    onMove: (space) => {
      setSpaceToMove(space);
    },
    items,
    spaces,
  });

  const handleAddItem = () => {
    router.push({
      pathname: '/item-form',
      params: { spaceId: currentSpaceId || '', mode: 'create' },
    });
  };

  const handleAddSpace = () => {
    spaceFormRef.current?.openCreateModal();
  };

  const handleFilterChange = (filter: FilterType) => {
    setFilterType(filter);
    // Clear search when changing filter
    if (filter !== 'all') {
      setSearchQuery('');
    }
  };

  const handleOrderChange = (order: OrderType) => {
    setOrderType(order);
  };

  const renderSpace = (space: StoredSpace) => (
    <SpaceCard
      space={space}
      onPress={() => navigationRef.current?.navigateToSpace(space)}
      onLongPress={spaceActions.handleLongPress}
      onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
    />
  );

  const renderItem = ({ item }: { item: any }) => (
    <ItemCard
      item={item}
      onPress={(item: StoredItem) => {
        router.push({
          pathname: '/item-form',
          params: { itemId: item.id, mode: 'edit' },
        });
      }}
      onLongPress={itemActions.handleLongPress}
      onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
    />
  );

  const renderCombinedItem = ({ item }: { item: { type: 'space' | 'item', data: any } }) => {
    if (item.type === 'space') {
      return renderSpace(item.data);
    }
    return renderItem({ item: item.data });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Navigation Section - handles breadcrumbs and search */}
      <NavigationSection
        ref={navigationRef}
        onNavigate={handleNavigate}
        showSearch={showSearch}
      />

      {/* Filter Bar */}
      <FilterBar
        filterType={filterType}
        orderType={orderType}
        onFilterChange={handleFilterChange}
        onOrderChange={handleOrderChange}
      />

      <FlatList
        data={filteredAndOrderedData}
        keyExtractor={(item) => `${item.type}-${item.data.id}`}
        renderItem={renderCombinedItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Nothing found' : filterType !== 'all' ? 'No items match this filter' : 'No spaces or items yet'}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try a different search' : filterType !== 'all' ? 'Try a different filter' : 'Tap + to add your first space or item'}
            </Text>
          </View>
        }
      />

      {/* Floating Action Buttons */}
      <View style={styles.floatingButtonContainer}>
        <TouchableOpacity
          style={styles.floatingButtonSpace}
          onPress={handleAddSpace}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>📁</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.floatingButton}
          onPress={handleAddItem}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Space Form Modals */}
      <SpaceFormModals
        ref={spaceFormRef}
        currentSpaceId={currentSpaceId}
      />

      {/* Full Screen Image Modal */}
      <FullScreenImageHandler ref={fullScreenImageRef} />

      {/* Item Actions Menu */}
      <ItemActionsMenu
        visible={itemActions.modalVisible}
        item={itemActions.selectedItem}
        onClose={itemActions.closeModal}
        onEdit={() => itemActions.handleAction('edit')}
        onMove={() => itemActions.handleAction('move')}
        onToggleRetired={() => itemActions.handleAction('retire')}
        onDelete={() => itemActions.handleAction('delete')}
      />

      {/* Space Actions Menu */}
      <SpaceActionsMenu
        visible={spaceActions.modalVisible}
        onClose={spaceActions.closeModal}
        onEdit={() => spaceActions.handleAction('edit')}
        onMove={() => spaceActions.handleAction('move')}
        onDelete={() => spaceActions.handleAction('delete')}
      />

      {/* Move Item Modal */}
      <MoveItemModal
        item={itemToMove}
        spaces={spaces}
      />

      {/* Move Space Modal */}
      <MoveSpaceModal
        space={spaceToMove}
        spaces={spaces}
      />
    </SafeAreaView>
  );
});

export default SpacesItemsListPage;
