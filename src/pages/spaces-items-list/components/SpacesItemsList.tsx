import { FlatList, View, Text, StyleSheet } from 'react-native';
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
import { RecentItemRow } from './RecentItemRow';
import { colors } from '../../../shared/theme/colors';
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
  /** Most recently added items, shown below the list. Omit to hide the section. */
  recentItems?: StoredItem[];
}

type ListRow =
  | { type: 'header'; key: string; label: string }
  | { type: 'space' | 'item'; data: any };

const sectionStyles = StyleSheet.create({
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 8,
    marginBottom: 12,
  },
  recentSection: {
    marginTop: 12,
  },
});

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
  recentItems = [],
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

  const spaceCount = data.filter((row) => row.type === 'space').length;
  const itemCount = data.length - spaceCount;

  // Insert a counted header before the first space and the first item
  const rows: ListRow[] = [];
  data.forEach((row, index) => {
    if (row.type === 'space' && index === 0) {
      rows.push({
        type: 'header',
        key: 'spaces',
        label: t(isSearchMode ? 'spacesItemsList.sectionSpaces' : 'spacesItemsList.sectionSpacesInside', { count: spaceCount }),
      });
    } else if (row.type === 'item' && (index === 0 || data[index - 1].type === 'space')) {
      rows.push({ type: 'header', key: 'items', label: t('spacesItemsList.sectionItems', { count: itemCount }) });
    }
    rows.push(row);
  });

  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => (row.type === 'header' ? `header-${row.key}` : `${row.type}-${row.data.id}`)}
      renderItem={({ item: row }) =>
        row.type === 'header' ? (
          <Text style={sectionStyles.sectionHeader} accessibilityRole="header">{row.label}</Text>
        ) : (
          renderCombinedItem({ item: row })
        )
      }
      contentContainerStyle={styles.listContainer}
      ListFooterComponent={
        recentItems.length > 0 ? (
          <View style={sectionStyles.recentSection}>
            <Text style={sectionStyles.sectionHeader} accessibilityRole="header">{t('spacesItemsList.recentlyAdded')}</Text>
            {recentItems.map((item) => (
              <RecentItemRow
                key={item.id}
                item={item}
                onPress={(pressed) => router.push({ pathname: '/item-form', params: { itemId: pressed.id, mode: 'edit' } })}
              />
            ))}
          </View>
        ) : null
      }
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
