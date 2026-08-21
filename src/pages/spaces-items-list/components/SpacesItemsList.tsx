import { FlatList, View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StoredItem, itemsStoreHelpers } from '../../../entities/item/itemsStore';
import { spacesStore$ } from '../../../entities/space/spacesStore';
import { ItemCard } from '../../../widgets/item-card';
import { SpaceCard } from '../../../widgets/space-card';
import { NavigationSectionRef } from './NavigationSection';
import { FullScreenImageHandlerRef } from './FullScreenImageHandler';
import { SpaceActionsMenuRef } from './SpaceActionsMenu';
import { ItemActionsMenuRef } from '../../../widgets/item-actions-menu';
import { getItemSpaceBreadcrumb, getSpaceParentPath } from '../../../entities/space/breadcrumbHelpers';
import type { FilterScope } from '../../../features/spaces-items-list/useItemFiltersAndOrdering';
import { styles } from '../SpacesItemsListPage.styles';

interface SpacesItemsListProps {
  data: Array<{ type: 'space' | 'item'; data: any }>;
  searchQuery: string;
  filterType: string;
  filterScope: FilterScope;
  navigationRef: React.RefObject<NavigationSectionRef | null>;
  fullScreenImageRef: React.RefObject<FullScreenImageHandlerRef | null>;
  spaceActionsMenuRef: React.RefObject<SpaceActionsMenuRef | null>;
  itemActionsMenuRef: React.RefObject<ItemActionsMenuRef | null>;
  selectionMode: boolean;
  selectedItemIds: Set<string>;
  onToggleItemSelection: (itemId: string) => void;
  onStartSelection: (itemId: string) => void;
}

export function SpacesItemsList({
  data,
  searchQuery,
  filterType,
  filterScope,
  navigationRef,
  fullScreenImageRef,
  spaceActionsMenuRef,
  itemActionsMenuRef,
  selectionMode,
  selectedItemIds,
  onToggleItemSelection,
  onStartSelection,
}: SpacesItemsListProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const spaces = spacesStore$.spaces.get();
  const isSearchMode = searchQuery.trim().length > 0 || (filterType !== 'all' && filterScope === 'everywhere');

  const renderCombinedItem = ({ item }: { item: { type: 'space' | 'item'; data: any } }) => {
    if (item.type === 'space') {
      const parentPath = getSpaceParentPath(item.data.id, spaces);

      return (
        <SpaceCard
          space={item.data}
          searchQuery={searchQuery}
          onPress={() => navigationRef.current?.navigateToSpace(item.data)}
          onLongPress={(space) => spaceActionsMenuRef.current?.showActions(space)}
          onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
          parentPath={parentPath}
        />
      );
    }

    const spaceBreadcrumb = isSearchMode
      ? getItemSpaceBreadcrumb(item.data.spaceId, spaces)
      : undefined;

    return (
      <ItemCard
        item={item.data}
        searchQuery={searchQuery}
        onPress={(item: StoredItem) => {
          if (selectionMode) {
            onToggleItemSelection(item.id);
          } else {
            router.push({
              pathname: '/item-form',
              params: { itemId: item.id, mode: 'edit' },
            });
          }
        }}
        onLongPress={(item) => {
          if (selectionMode) {
            onToggleItemSelection(item.id);
          } else {
            onStartSelection(item.id);
          }
        }}
        onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
        onOpenActions={(item) => itemActionsMenuRef.current?.showActions(item)}
        onQuantityIncrement={(item) => itemsStoreHelpers.incrementQuantity(item.id)}
        onQuantityDecrement={(item) => itemsStoreHelpers.decrementQuantity(item.id)}
        spaceBreadcrumb={spaceBreadcrumb}
        selectionMode={selectionMode}
        isSelected={selectedItemIds.has(item.data.id)}
        onToggleSelection={() => onToggleItemSelection(item.data.id)}
      />
    );
  };

  return (
    <FlatList
      data={data}
      keyExtractor={(item) => `${item.type}-${item.data.id}`}
      renderItem={renderCombinedItem}
      contentContainerStyle={styles.listContainer}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {searchQuery
              ? t('spacesItemsList.emptyTitleSearch')
              : filterType !== 'all'
                ? t('spacesItemsList.emptyTitleFiltered')
                : t('spacesItemsList.emptyTitleDefault')}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? t('spacesItemsList.emptySubtitleSearch')
              : filterType !== 'all'
                ? t('spacesItemsList.emptySubtitleFiltered')
                : t('spacesItemsList.emptySubtitleDefault')}
          </Text>
        </View>
      }
    />
  );
}
