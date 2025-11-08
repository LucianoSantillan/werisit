import { FlatList, View, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { StoredItem, itemsStoreHelpers } from '../../../features/items/itemsStore';
import { ItemCard } from '../../../widgets/item-card';
import { SpaceCard } from '../../../widgets/space-card';
import { NavigationSectionRef } from './NavigationSection';
import { FullScreenImageHandlerRef } from './FullScreenImageHandler';
import { SpaceActionsMenuRef } from './SpaceActionsMenu';
import { ItemActionsMenuRef } from '../../../widgets/item-actions-menu';
import { styles } from '../SpacesItemsListPage.styles';

interface SpacesItemsListProps {
  data: Array<{ type: 'space' | 'item'; data: any }>;
  searchQuery: string;
  filterType: string;
  navigationRef: React.RefObject<NavigationSectionRef | null>;
  fullScreenImageRef: React.RefObject<FullScreenImageHandlerRef | null>;
  spaceActionsMenuRef: React.RefObject<SpaceActionsMenuRef | null>;
  itemActionsMenuRef: React.RefObject<ItemActionsMenuRef | null>;
}

export function SpacesItemsList({
  data,
  searchQuery,
  filterType,
  navigationRef,
  fullScreenImageRef,
  spaceActionsMenuRef,
  itemActionsMenuRef,
}: SpacesItemsListProps) {
  const router = useRouter();
  const renderCombinedItem = ({ item }: { item: { type: 'space' | 'item'; data: any } }) => {
    if (item.type === 'space') {
      return (
        <SpaceCard
          space={item.data}
          onPress={() => navigationRef.current?.navigateToSpace(item.data)}
          onLongPress={(space) => spaceActionsMenuRef.current?.showActions(space)}
          onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
        />
      );
    }

    return (
      <ItemCard
        item={item.data}
        onPress={(item: StoredItem) => {
          router.push({
            pathname: '/item-form',
            params: { itemId: item.id, mode: 'edit' },
          });
        }}
        onLongPress={(item) => itemActionsMenuRef.current?.showActions(item)}
        onImagePress={(imageUrl) => fullScreenImageRef.current?.showImage(imageUrl)}
        onQuantityIncrement={(item) => itemsStoreHelpers.incrementQuantity(item.id)}
        onQuantityDecrement={(item) => itemsStoreHelpers.decrementQuantity(item.id)}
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
            {searchQuery ? 'Nothing found' : filterType !== 'all' ? 'No items match this filter' : 'No spaces or items yet'}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery ? 'Try a different search' : filterType !== 'all' ? 'Try a different filter' : 'Tap + to add your first space or item'}
          </Text>
        </View>
      }
    />
  );
}
