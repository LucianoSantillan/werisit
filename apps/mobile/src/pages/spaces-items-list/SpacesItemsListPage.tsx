import { useState } from 'react';
import { View, TouchableOpacity, Text, TextInput, ScrollView, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { observer } from '@legendapp/state/react';
import { itemsStore$, StoredItem } from '../../features/items/itemsStore';
import { spacesStore$, StoredSpace } from '../../features/spaces/spacesStore';
import { ItemCard } from '../../widgets/item-card';
import { SpaceCard } from '../../widgets/space-card';
import { ItemActionsMenu } from '../../widgets/item-actions-menu';
import { SpaceActionsMenu } from '../../widgets/space-actions-menu';
import { AddActionMenu } from '../../widgets/add-action-menu';
import { ItemFormModal } from '../../widgets/item-form-modal';
import { MoveItemModal, MoveSpaceModal } from '../../widgets/move-modal';
import { FullScreenImageModal } from '../../widgets/image-preview-modal';
import { useSpacesItemsFilter, useBreadcrumbNavigation, useItemFiltersAndOrdering } from '../../shared/hooks';
import { useItemForm, useSpaceForm, useItemActions, useSpaceActions } from '../../shared/hooks';
import type { FilterType, OrderType } from '../../shared/hooks';
import { SpaceFormModals, FilterBar } from './components';
import { styles } from './SpacesItemsListPage.styles';

const SpacesItemsListPage = observer(function SpacesItemsListPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [fullScreenImageUrl, setFullScreenImageUrl] = useState<string | null>(null);
  const [moveItemModalVisible, setMoveItemModalVisible] = useState(false);
  const [itemToMove, setItemToMove] = useState<StoredItem | null>(null);
  const [moveSpaceModalVisible, setMoveSpaceModalVisible] = useState(false);
  const [spaceToMove, setSpaceToMove] = useState<StoredSpace | null>(null);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [orderType, setOrderType] = useState<OrderType>('none');

  // Get items and spaces from Legend store reactively
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  // Determine if we should show search (not shown when filter is active)
  const showSearch = filterType === 'all';

  // Use breadcrumb navigation hook
  const { currentSpaceId, breadcrumbs, navigateToSpace, navigateToBreadcrumb, resetToHome } = useBreadcrumbNavigation({
    spaces,
    isSearching: searchQuery.trim().length > 0 && showSearch,
    onSearchClear: () => setSearchQuery(''),
  });

  // Use filter hook for search and hierarchical navigation
  const { isSearching, combinedData } = useSpacesItemsFilter({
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

  // Use item form hook
  const itemForm = useItemForm({ currentSpaceId });

  // Use space form hook
  const spaceForm = useSpaceForm({ currentSpaceId });

  // Use item actions hook
  const itemActions = useItemActions({
    onEdit: itemForm.openEditModal,
    onMove: (item) => {
      setItemToMove(item);
      setMoveItemModalVisible(true);
    },
  });

  // Use space actions hook
  const spaceActions = useSpaceActions({
    onEdit: spaceForm.openEditModal,
    onMove: (space) => {
      setSpaceToMove(space);
      setMoveSpaceModalVisible(true);
    },
    items,
    spaces,
  });

  const handleAddPress = () => {
    setShowActionMenu(true);
  };

  const handleAddItem = () => {
    setShowActionMenu(false);
    itemForm.openCreateModal();
  };

  const handleAddSpace = () => {
    setShowActionMenu(false);
    spaceForm.openCreateModal();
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
      onPress={navigateToSpace}
      onLongPress={spaceActions.handleLongPress}
      onImagePress={(imageUrl) => setFullScreenImageUrl(imageUrl)}
    />
  );

  const renderItem = ({ item }: { item: any }) => (
    <ItemCard
      item={item}
      onPress={itemForm.openEditModal}
      onLongPress={itemActions.handleLongPress}
      onImagePress={(imageUrl) => setFullScreenImageUrl(imageUrl)}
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
      {/* Breadcrumb Navigation - hidden when searching */}
      {!isSearching && (
        <View style={styles.breadcrumbContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {breadcrumbs.map((crumb, index) => (
              <View key={`${crumb.id}-${index}`} style={styles.breadcrumbItem}>
                <TouchableOpacity onPress={() => navigateToBreadcrumb(index)}>
                  <Text style={[
                    styles.breadcrumbText,
                    index === breadcrumbs.length - 1 && styles.breadcrumbTextActive
                  ]}>
                    {crumb.name}
                  </Text>
                </TouchableOpacity>
                {index < breadcrumbs.length - 1 && (
                  <Text style={styles.breadcrumbSeparator}> / </Text>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Search input - hidden when filter is active */}
      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            testID="search-input"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search..."
            placeholderTextColor="#999"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              style={styles.clearSearchButton}
              onPress={() => {
                setSearchQuery('');
                // Return to root when clearing search
                resetToHome();
              }}
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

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

      <AddActionMenu
        visible={showActionMenu}
        onClose={() => setShowActionMenu(false)}
        onAddItem={handleAddItem}
        onAddSpace={handleAddSpace}
      />

      <TouchableOpacity
        style={styles.floatingButton}
        onPress={handleAddPress}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>+</Text>
      </TouchableOpacity>

      {/* Create Item Modal */}
      <ItemFormModal
        visible={itemForm.modalVisible}
        mode="create"
        name={itemForm.name}
        description={itemForm.description}
        imageUrl={itemForm.imageUrl}
        tags={itemForm.tags}
        tagInput={itemForm.tagInput}
        retired={itemForm.retired}
        deletableDate={itemForm.deletableDate}
        isAnalyzingImage={itemForm.isAnalyzingImage}
        onNameChange={itemForm.setName}
        onDescriptionChange={itemForm.setDescription}
        onTagInputChange={itemForm.setTagInput}
        onRetiredChange={itemForm.setRetired}
        onDeletableDateChange={itemForm.setDeletableDate}
        onPickImage={itemForm.handlePickImage}
        onClearImage={itemForm.clearImage}
        onAddTag={itemForm.handleAddTag}
        onRemoveTag={itemForm.handleRemoveTag}
        onAIHelper={itemForm.handleAIHelper}
        onCancel={itemForm.handleCancel}
        onSave={itemForm.handleSave}
      />

      {/* Edit Item Modal */}
      <ItemFormModal
        visible={itemForm.editModalVisible}
        mode="edit"
        name={itemForm.name}
        description={itemForm.description}
        imageUrl={itemForm.imageUrl}
        tags={itemForm.tags}
        tagInput={itemForm.tagInput}
        retired={itemForm.retired}
        deletableDate={itemForm.deletableDate}
        isAnalyzingImage={itemForm.isAnalyzingImage}
        onNameChange={itemForm.setName}
        onDescriptionChange={itemForm.setDescription}
        onTagInputChange={itemForm.setTagInput}
        onRetiredChange={itemForm.setRetired}
        onDeletableDateChange={itemForm.setDeletableDate}
        onPickImage={itemForm.handlePickImage}
        onClearImage={itemForm.clearImage}
        onAddTag={itemForm.handleAddTag}
        onRemoveTag={itemForm.handleRemoveTag}
        onAIHelper={itemForm.handleAIHelper}
        onCancel={itemForm.handleEditCancel}
        onSave={itemForm.handleUpdate}
      />

      {/* Space Form Modals */}
      <SpaceFormModals
        createModalVisible={spaceForm.modalVisible}
        editModalVisible={spaceForm.editModalVisible}
        name={spaceForm.name}
        imageUrl={spaceForm.imageUrl}
        onNameChange={spaceForm.setName}
        onPickImage={spaceForm.handlePickImage}
        onClearImage={spaceForm.clearImage}
        onCreateCancel={spaceForm.handleCancel}
        onCreateSave={spaceForm.handleSave}
        onEditCancel={spaceForm.handleEditCancel}
        onEditSave={spaceForm.handleUpdate}
      />

      {/* Full Screen Image Modal */}
      <FullScreenImageModal
        visible={fullScreenImageUrl !== null}
        imageUrl={fullScreenImageUrl}
        onClose={() => setFullScreenImageUrl(null)}
      />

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
        visible={moveItemModalVisible}
        item={itemToMove}
        spaces={spaces}
        onClose={() => {
          setMoveItemModalVisible(false);
          setItemToMove(null);
        }}
      />

      {/* Move Space Modal */}
      <MoveSpaceModal
        visible={moveSpaceModalVisible}
        space={spaceToMove}
        spaces={spaces}
        onClose={() => {
          setMoveSpaceModalVisible(false);
          setSpaceToMove(null);
        }}
      />
    </SafeAreaView>
  );
});

export default SpacesItemsListPage;
