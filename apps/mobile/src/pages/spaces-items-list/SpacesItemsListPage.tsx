import { JSX, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Alert,
  FlatList,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Item, Space } from '@fordevreason/shared';
import { observer } from '@legendapp/state/react';
import { itemsStore$, itemsStoreHelpers, StoredItem } from '../../features/items/itemsStore';
import { spacesStore$, spacesStoreHelpers, StoredSpace } from '../../features/spaces/spacesStore';
import { analyzeImageForItem } from '../../features/ai-analysis/analyzeImage';
import { ItemCard } from '../../widgets/item-card';
import { SpaceCard } from '../../widgets/space-card';
import { ItemActionsMenu } from '../../widgets/item-actions-menu';
import { SpaceActionsMenu } from '../../widgets/space-actions-menu';
import { useImagePicker } from '../../shared/hooks/useImagePicker';
import { useSpacesItemsFilter } from '../../shared/hooks/useSpacesItemsFilter';
import { useBreadcrumbNavigation } from '../../shared/hooks/useBreadcrumbNavigation';
import { styles } from './SpacesItemsListPage.styles';

const SpacesItemsListPage = observer(function SpacesItemsListPage() {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [spaceModalVisible, setSpaceModalVisible] = useState(false);
  const [editSpaceModalVisible, setEditSpaceModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const { imageUrl, setImageUrl, handlePickImage, clearImage } = useImagePicker();
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [retired, setRetired] = useState(false);
  const [deletableDate, setDeletableDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<StoredItem | null>(null);
  const [editingSpace, setEditingSpace] = useState<StoredSpace | null>(null);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [fullScreenImageUrl, setFullScreenImageUrl] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [moveItemModalVisible, setMoveItemModalVisible] = useState(false);
  const [itemToMove, setItemToMove] = useState<StoredItem | null>(null);
  const [expandedSpaces, setExpandedSpaces] = useState<Set<string>>(new Set());
  const [itemActionsModalVisible, setItemActionsModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StoredItem | null>(null);
  const [moveSpaceModalVisible, setMoveSpaceModalVisible] = useState(false);
  const [spaceToMove, setSpaceToMove] = useState<StoredSpace | null>(null);

  // Get items and spaces from Legend store reactively
  const items = itemsStore$.items.get();
  const spaces = spacesStore$.spaces.get();

  // Use breadcrumb navigation hook
  const { currentSpaceId, breadcrumbs, navigateToSpace, navigateToBreadcrumb, resetToHome } = useBreadcrumbNavigation({
    spaces,
    isSearching: searchQuery.trim().length > 0,
    onSearchClear: () => setSearchQuery(''),
  });

  // Use filter hook for search and hierarchical navigation
  const { isSearching, filteredSpaces, filteredItems, combinedData } = useSpacesItemsFilter({
    searchQuery,
    currentSpaceId,
    items,
    spaces,
  });

  // Format date input as dd/mm/yy
  const formatDateInput = (text: string) => {
    // Remove all non-numeric characters
    const numbers = text.replace(/\D/g, '');

    // Format based on length
    if (numbers.length <= 2) {
      return numbers;
    } else if (numbers.length <= 4) {
      return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
    } else {
      return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 6)}`;
    }
  };

  const handleDeletableDateChange = (text: string) => {
    const formatted = formatDateInput(text);
    setDeletableDate(formatted);
  };

  // Parse dd/mm/yy format to Date object
  const parseDateString = (dateStr: string): Date | undefined => {
    if (!dateStr || dateStr.length < 8) return undefined;

    const parts = dateStr.split('/');
    if (parts.length !== 3) return undefined;

    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // Months are 0-indexed
    const year = 2000 + parseInt(parts[2], 10); // Convert yy to yyyy

    const date = new Date(year, month, day);

    // Validate the date is valid
    if (date.getDate() !== day || date.getMonth() !== month || date.getFullYear() !== year) {
      return undefined;
    }

    return date;
  };

  // Format Date object to dd/mm/yy string
  const formatDateToString = (date: Date | string | undefined): string => {
    if (!date) return '';

    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return '';

    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear().toString().slice(-2);

    return `${day}/${month}/${year}`;
  };

  const handleAddPress = () => {
    setShowActionMenu(true);
  };

  const handleAddItem = () => {
    setShowActionMenu(false);
    setModalVisible(true);
  };

  const handleAddSpace = () => {
    setShowActionMenu(false);
    setSpaceModalVisible(true);
  };

  const handleEditPress = (item: StoredItem) => {
    setEditingItem(item);
    setName(item.name);
    setDescription(item.description || '');
    setImageUrl(item.images?.[0] || '');
    setTags(item.tags || []);
    setRetired(item.retired || false);
    setDeletableDate(formatDateToString(item.deletableDate));
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    console.log('[handleSave] Starting save with state:', { name, description, imageUrl, tags, tagsLength: tags.length, deletableDate });

    // Validate item before saving
    const images = imageUrl ? [imageUrl] : undefined;
    const parsedDate = parseDateString(deletableDate);
    const itemParams = {
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
      deletableDate: parsedDate,
    };

    console.log('[handleSave] Validating item with params:', itemParams);

    const validationResult = await Item.validate(itemParams);

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    // Create the item using the aggregate
    try {
      console.log('[handleSave] Creating item with params:', itemParams);
      const item = await Item.create(itemParams);

      console.log('[handleSave] Item created:', item.toJSON());

      const itemToSave = {
        ...item.toJSON(),
        spaceId: currentSpaceId || undefined,
        createdAt: new Date().toISOString(),
        deletableDate: parsedDate?.toISOString(),
      };

      console.log('[handleSave] Saving item to store:', itemToSave);

      // Save to Legend store (offline-first local storage)
      itemsStoreHelpers.addItem(itemToSave);

      // Reset form and close modal
      setModalVisible(false);
      setName('');
      setDescription('');
      clearImage();
      setTags([]);
      setTagInput('');
      setDeletableDate('');
    } catch (error) {
      Alert.alert('Error', 'Failed to create item');
      console.error('Error creating item:', error);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    setName('');
    setDescription('');
    clearImage();
    setTags([]);
    setTagInput('');
    setDeletableDate('');
  };

  const handleUpdate = async () => {
    if (!editingItem) return;

    // Validate item before updating
    const images = imageUrl ? [imageUrl] : undefined;
    const parsedDate = parseDateString(deletableDate);
    const validationResult = await Item.validate({
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
      deletableDate: parsedDate,
    });

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map(err => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    try {
      console.log('[handleUpdate] Updating item with tags:', tags);
      const updates = {
        name,
        description: description || undefined,
        images,
        tags: tags.length > 0 ? tags : undefined,
        deletableDate: parsedDate?.toISOString(),
        retired,
      };
      console.log('[handleUpdate] Update payload:', updates);

      // Update the item in the store
      itemsStoreHelpers.updateItem(editingItem.id, updates);

      console.log('[handleUpdate] Item updated in store');

      // Reset form and close modal
      handleEditCancel();
    } catch (error) {
      Alert.alert('Error', 'Failed to update item');
      console.error('Error updating item:', error);
    }
  };

  const handleEditCancel = () => {
    setEditModalVisible(false);
    setEditingItem(null);
    setName('');
    setDescription('');
    clearImage();
    setTags([]);
    setTagInput('');
    setRetired(false);
    setDeletableDate('');
  };

  const handleDeletePress = (item: StoredItem) => {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to delete "${item.name}"?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            itemsStoreHelpers.markAsDeleted(item.id);
          },
        },
      ]
    );
  };

  const handleSaveSpace = async () => {
    try {
      console.log('handleSaveSpace called with name:', name, 'imageUrl:', imageUrl, 'currentSpaceId:', currentSpaceId);

      // Validate space before saving
      console.log('About to validate space...');
      const validationResult = await Space.validate({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      console.log('Validation result:', validationResult);

      if (!validationResult.success && validationResult.errors) {
        // Show validation errors
        const errorMessages = validationResult.errors.map((err: { message: string }) => err.message);
        console.log('Validation errors:', errorMessages);
        Alert.alert('Validation Error', errorMessages.join('\n'));
        return;
      }

      // Create the space using the aggregate
      console.log('Creating space with params:', { name, image: imageUrl || undefined, parentSpaceId: currentSpaceId || undefined });

      const space = await Space.create({
        name,
        image: imageUrl || undefined,
        parentSpaceId: currentSpaceId || undefined,
      });

      console.log('Space created successfully:', space.toJSON());

      // Generate visible ID for the space
      const visibleId = spacesStoreHelpers.generateNextVisibleId();
      console.log('Generated visible ID:', visibleId);

      // Save to Legend store (offline-first local storage)
      spacesStoreHelpers.addSpace({
        ...space.toJSON(),
        visibleId,
        createdAt: new Date().toISOString(),
      });

      console.log('Space saved to store with visible ID:', visibleId);

      // Reset form and close modal
      handleSpaceCancel();
    } catch (error) {
      console.error('Error in handleSaveSpace:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      Alert.alert('Error', `Failed to create space: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleSpaceCancel = () => {
    setSpaceModalVisible(false);
    setName('');
    clearImage();
  };


  const [spaceActionsModalVisible, setSpaceActionsModalVisible] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState<StoredSpace | null>(null);

  const handleSpaceLongPress = (space: StoredSpace) => {
    setSelectedSpace(space);
    setSpaceActionsModalVisible(true);
  };

  const handleSpaceAction = (action: 'edit' | 'move' | 'delete') => {
    if (!selectedSpace) return;

    setSpaceActionsModalVisible(false);

    if (action === 'edit') {
      handleEditSpace(selectedSpace);
    } else if (action === 'move') {
      setSpaceToMove(selectedSpace);
      setMoveSpaceModalVisible(true);
    } else if (action === 'delete') {
      handleDeleteSpace(selectedSpace);
    }

    setSelectedSpace(null);
  };

  const handleEditSpace = (space: StoredSpace) => {
    setEditingSpace(space);
    setName(space.name);
    setImageUrl(space.image || '');
    setEditSpaceModalVisible(true);
  };

  const handleUpdateSpace = async () => {
    if (!editingSpace) return;

    // Validate space before updating
    const validationResult = await Space.validate({
      name,
      image: imageUrl || undefined,
    });

    if (!validationResult.success && validationResult.errors) {
      // Show validation errors
      const errorMessages = validationResult.errors.map((err: { message: string }) => err.message);
      Alert.alert('Validation Error', errorMessages.join('\n'));
      return;
    }

    try {
      // Update the space in the store
      spacesStoreHelpers.updateSpace(editingSpace.id, {
        name,
        image: imageUrl || undefined,
      });

      // Reset form and close modal
      handleEditSpaceCancel();
    } catch (error) {
      Alert.alert('Error', 'Failed to update space');
      console.error('Error updating space:', error);
    }
  };

  const handleEditSpaceCancel = () => {
    setEditSpaceModalVisible(false);
    setEditingSpace(null);
    setName('');
    clearImage();
  };

  const handleDeleteSpace = (space: StoredSpace) => {
    // Get count of descendant spaces and items
    const descendantSpaceIds = spacesStoreHelpers.getAllDescendantSpaceIds(space.id);
    const allSpaceIds = [space.id, ...descendantSpaceIds];

    // Count items in this space and all descendant spaces
    const itemsInSpaces = Object.values(items).filter(
      item => !item.deletedAt && item.spaceId && allSpaceIds.includes(item.spaceId)
    );

    const totalSpaces = allSpaceIds.length;
    const totalItems = itemsInSpaces.length;

    let message = `Are you sure you want to delete "${space.name}"?`;
    if (totalSpaces > 1 || totalItems > 0) {
      message += '\n\nThis will also delete:';
      if (totalSpaces > 1) {
        message += `\n• ${totalSpaces - 1} nested space${totalSpaces - 1 === 1 ? '' : 's'}`;
      }
      if (totalItems > 0) {
        message += `\n• ${totalItems} item${totalItems === 1 ? '' : 's'}`;
      }
    }

    Alert.alert(
      'Delete Space',
      message,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            // Delete the space and all descendant spaces
            allSpaceIds.forEach(spaceId => {
              spacesStoreHelpers.markAsDeleted(spaceId);
            });

            // Delete all items in these spaces
            itemsInSpaces.forEach(item => {
              itemsStoreHelpers.markAsDeleted(item.id);
            });
          },
        },
      ]
    );
  };


  const handleAIHelper = async () => {
    if (!imageUrl) {
      Alert.alert('No Image', 'Please add an image first to use AI helper.');
      return;
    }

    try {
      setIsAnalyzingImage(true);
      console.log('Starting AI analysis...');

      const result = await analyzeImageForItem(imageUrl);

      console.log('AI analysis complete:', result);

      // Pre-fill the form with AI suggestions
      setName(result.name);
      if (result.tags && result.tags.length > 0) {
        setTags(result.tags);
      }

      Alert.alert(
        'AI Suggestions Ready',
        'The name and tags have been filled with AI suggestions. You can edit them before saving.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('AI analysis error:', error);
      Alert.alert(
        'AI Helper Failed',
        error instanceof Error ? error.message : 'Could not analyze the image. Please try again or fill manually.'
      );
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      if (tags.length >= 20) {
        Alert.alert('Tag Limit', 'Maximum 20 tags allowed');
        return;
      }
      if (trimmedTag.length > 30) {
        Alert.alert('Tag Too Long', 'Tag must be less than 30 characters');
        return;
      }
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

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

  const handleMoveItem = (targetSpaceId: string | null) => {
    if (!itemToMove) return;

    // Check if trying to move to current location
    const currentSpaceId = itemToMove.spaceId || null;
    if (currentSpaceId === targetSpaceId) {
      Alert.alert('Already There', 'This item is already in this location.');
      return;
    }

    itemsStoreHelpers.updateItem(itemToMove.id, {
      spaceId: targetSpaceId || undefined,
    });

    setMoveItemModalVisible(false);
    setItemToMove(null);
  };

  const isDescendantOf = (childId: string, potentialAncestorId: string): boolean => {
    let currentId: string | undefined = childId;

    while (currentId) {
      if (currentId === potentialAncestorId) {
        return true;
      }
      currentId = spaces[currentId]?.parentSpaceId;
    }

    return false;
  };

  const handleMoveSpace = (targetSpaceId: string | null) => {
    if (!spaceToMove) return;

    // Check if trying to move to current location
    const currentParentId = spaceToMove.parentSpaceId || null;
    if (currentParentId === targetSpaceId) {
      Alert.alert('Already There', 'This space is already in this location.');
      return;
    }

    // Prevent moving a space into itself
    if (targetSpaceId === spaceToMove.id) {
      Alert.alert('Invalid Move', 'Cannot move a space into itself.');
      return;
    }

    // Prevent moving a space into one of its descendants (circular reference)
    if (targetSpaceId && isDescendantOf(targetSpaceId, spaceToMove.id)) {
      Alert.alert('Invalid Move', 'Cannot move a space into one of its own child spaces.');
      return;
    }

    spacesStoreHelpers.updateSpace(spaceToMove.id, {
      parentSpaceId: targetSpaceId || undefined,
    });

    setMoveSpaceModalVisible(false);
    setSpaceToMove(null);
  };

  const buildSpaceTree = () => {
    // Get root spaces (no parent)
    const rootSpaces = Object.values(spaces).filter(
      space => !space.deletedAt && !space.parentSpaceId
    );

    return rootSpaces;
  };

  const getChildSpaces = (parentId: string): StoredSpace[] => {
    return Object.values(spaces).filter(
      space => !space.deletedAt && space.parentSpaceId === parentId
    );
  };

  const renderSpaceTreeItem = (space: StoredSpace, depth: number = 0): JSX.Element => {
    const childSpaces = getChildSpaces(space.id);
    const hasChildren = childSpaces.length > 0;
    const isExpanded = expandedSpaces.has(space.id);
    

    // Check if this is the current space for item or space being moved
    const isCurrentSpaceForItem = itemToMove?.spaceId === space.id;
    const isCurrentSpaceForSpace = spaceToMove?.parentSpaceId === space.id;
    const isSpaceBeingMoved = spaceToMove?.id === space.id;
    const isDescendantOfMovingSpace = spaceToMove ? isDescendantOf(space.id, spaceToMove.id) : false;

    const showAsCurrent = isCurrentSpaceForItem || isCurrentSpaceForSpace;
    const showAsInvalid = isSpaceBeingMoved || isDescendantOfMovingSpace;

    return (
      <View key={space.id}>
        <TouchableOpacity
          style={[
            styles.spaceTreeItem,
            { paddingLeft: 16 + depth * 20 },
            (showAsCurrent || showAsInvalid) && styles.spaceTreeItemCurrent,
          ]}
          onPress={() => {
            if (itemToMove) {
              handleMoveItem(space.id);
            } else if (spaceToMove) {
              handleMoveSpace(space.id);
            }
          }}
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
            <Text style={styles.spaceTreeIcon}>📁</Text>
            <Text style={[styles.spaceTreeName, (showAsCurrent || showAsInvalid) && styles.spaceTreeNameCurrent]}>
              {space.name}
            </Text>
            {showAsCurrent && <Text style={styles.currentBadge}>(current)</Text>}
            {isSpaceBeingMoved && <Text style={styles.currentBadge}>(this space)</Text>}
            {isDescendantOfMovingSpace && <Text style={styles.currentBadge}>(child)</Text>}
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

  const renderSpace = (space: StoredSpace) => (
    <SpaceCard
      space={space}
      onPress={navigateToSpace}
      onLongPress={handleSpaceLongPress}
      onImagePress={(imageUrl) => setFullScreenImageUrl(imageUrl)}
    />
  );

  const handleItemLongPress = (item: StoredItem) => {
    setSelectedItem(item);
    setItemActionsModalVisible(true);
  };

  const handleItemAction = (action: 'edit' | 'move' | 'retire' | 'delete') => {
    if (!selectedItem) return;

    setItemActionsModalVisible(false);

    if (action === 'edit') {
      handleEditPress(selectedItem);
    } else if (action === 'move') {
      setItemToMove(selectedItem);
      setMoveItemModalVisible(true);
    } else if (action === 'retire') {
      itemsStoreHelpers.toggleRetired(selectedItem.id);
    } else if (action === 'delete') {
      handleDeletePress(selectedItem);
    }

    setSelectedItem(null);
  };

  const renderItem = ({ item }: { item: any }) => (
    <ItemCard
      item={item}
      onPress={handleEditPress}
      onLongPress={handleItemLongPress}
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

      <FlatList
        data={combinedData}
        keyExtractor={(item) => `${item.type}-${item.data.id}`}
        renderItem={renderCombinedItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'Nothing found' : 'No spaces or items yet'}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try a different search' : 'Tap + to add your first space or item'}
            </Text>
          </View>
        }
      />

      {showActionMenu && (
        <TouchableOpacity
          style={styles.actionMenuOverlay}
          onPress={() => setShowActionMenu(false)}
          activeOpacity={1}
        >
          <View style={styles.actionMenu}>
            <TouchableOpacity
              style={styles.actionMenuItem}
              onPress={handleAddItem}
              activeOpacity={0.7}
            >
              <Text style={styles.actionMenuText}>+ Add Item</Text>
            </TouchableOpacity>
            <View style={styles.actionMenuDivider} />
            <TouchableOpacity
              style={styles.actionMenuItem}
              onPress={handleAddSpace}
              activeOpacity={0.7}
            >
              <Text style={styles.actionMenuText}>+ Add Space</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.floatingButton}
        onPress={handleAddPress}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>+</Text>
      </TouchableOpacity>

      {/* Create Item Modal - onRequestClose set to empty function to prevent back button from closing modal
          This allows hideKeyboard to work in tests without dismissing the modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Item</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter description"
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Photo</Text>
                {imageUrl ? (
                  <View>
                    <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              {imageUrl && (
                <TouchableOpacity
                  style={styles.aiHelperButton}
                  onPress={handleAIHelper}
                  disabled={isAnalyzingImage}
                >
                  <Text style={styles.aiHelperText}>
                    {isAnalyzingImage ? '✨ Analyzing...' : '✨ AI Helper'}
                  </Text>
                </TouchableOpacity>
              )}

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Tags</Text>
                <View style={styles.tagInputRow}>
                  <TextInput
                    style={[styles.input, styles.tagInput]}
                    value={tagInput}
                    onChangeText={setTagInput}
                    placeholder="Add tag"
                    placeholderTextColor="#999"
                    onSubmitEditing={handleAddTag}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={styles.addTagButton}
                    onPress={handleAddTag}
                  >
                    <Text style={styles.addTagButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
                {tags.length > 0 && (
                  <View style={styles.tagsContainer}>
                    {tags.map((tag, index) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                        <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                          <Text style={styles.tagRemove}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Deletable Date (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={deletableDate}
                  onChangeText={handleDeletableDateChange}
                  placeholder="DD/MM/YY (e.g., 31/10/25)"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  maxLength={8}
                />
                <Text style={styles.dateHint}>Enter the date when this item can be deleted or is no longer needed</Text>
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSave}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Item Modal - onRequestClose set to empty function to prevent back button from closing modal
          This allows hideKeyboard to work in tests without dismissing the modal */}
      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Item</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter description"
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Photo</Text>
                {imageUrl ? (
                  <View>
                    <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Photo</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Tags</Text>
                <View style={styles.tagInputRow}>
                  <TextInput
                    style={[styles.input, styles.tagInput]}
                    value={tagInput}
                    onChangeText={setTagInput}
                    placeholder="Add tag"
                    placeholderTextColor="#999"
                    onSubmitEditing={handleAddTag}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    style={styles.addTagButton}
                    onPress={handleAddTag}
                  >
                    <Text style={styles.addTagButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
                {tags.length > 0 && (
                  <View style={styles.tagsContainer}>
                    {tags.map((tag, index) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                        <TouchableOpacity onPress={() => handleRemoveTag(tag)}>
                          <Text style={styles.tagRemove}>✕</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Deletable Date (Optional)</Text>
                <TextInput
                  style={styles.input}
                  value={deletableDate}
                  onChangeText={handleDeletableDateChange}
                  placeholder="DD/MM/YY (e.g., 31/10/25)"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                  maxLength={8}
                />
                <Text style={styles.dateHint}>Enter the date when this item can be deleted or is no longer needed</Text>
              </View>

              <View style={styles.inputContainer}>
                <View style={styles.switchRow}>
                  <View style={styles.switchLabelContainer}>
                    <Text style={styles.label}>Retired/Taken</Text>
                    <Text style={styles.switchDescription}>
                      Item temporarily out for use
                    </Text>
                  </View>
                  <Switch
                    value={retired}
                    onValueChange={setRetired}
                    trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                    thumbColor={retired ? '#2196F3' : '#f4f3f4'}
                  />
                </View>
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleEditCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleUpdate}
              >
                <Text style={styles.saveButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Space Modal - onRequestClose set to empty function to prevent back button from closing modal
          This allows hideKeyboard to work in tests without dismissing the modal */}
      <Modal
        visible={editSpaceModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Space</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter space name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Image (Optional)</Text>
                {imageUrl ? (
                  <View>
                    <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Image</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleEditSpaceCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleUpdateSpace}
              >
                <Text style={styles.saveButtonText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create Space Modal - onRequestClose set to empty function to prevent back button from closing modal
          This allows hideKeyboard to work in tests without dismissing the modal */}
      <Modal
        visible={spaceModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {}}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Create New Space</Text>

            <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter space name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Image (Optional)</Text>
                {imageUrl ? (
                  <View>
                    <Image source={{ uri: imageUrl }} style={styles.imagePreview} />
                    <TouchableOpacity
                      style={styles.clearImageButton}
                      onPress={clearImage}
                    >
                      <Text style={styles.clearImageText}>✕ Clear Image</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={handlePickImage}
                  >
                    <Text style={styles.photoButtonText}>+ Add Image</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.button, styles.cancelButton]}
                onPress={handleSpaceCancel}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.saveButton]}
                onPress={handleSaveSpace}
              >
                <Text style={styles.saveButtonText}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={fullScreenImageUrl !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setFullScreenImageUrl(null)}
      >
        <TouchableOpacity
          style={styles.fullScreenImageModal}
          onPress={() => setFullScreenImageUrl(null)}
          activeOpacity={1}
        >
          {fullScreenImageUrl && (
            <Image
              source={{ uri: fullScreenImageUrl }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setFullScreenImageUrl(null)}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <ItemActionsMenu
        visible={itemActionsModalVisible}
        item={selectedItem}
        onClose={() => {
          setItemActionsModalVisible(false);
          setSelectedItem(null);
        }}
        onEdit={() => handleItemAction('edit')}
        onMove={() => handleItemAction('move')}
        onToggleRetired={() => handleItemAction('retire')}
        onDelete={() => handleItemAction('delete')}
      />

      <SpaceActionsMenu
        visible={spaceActionsModalVisible}
        onClose={() => {
          setSpaceActionsModalVisible(false);
          setSelectedSpace(null);
        }}
        onEdit={() => handleSpaceAction('edit')}
        onMove={() => handleSpaceAction('move')}
        onDelete={() => handleSpaceAction('delete')}
      />

      <Modal
        visible={moveItemModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setMoveItemModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.spaceTreeModal}>
            <View style={styles.spaceTreeHeader}>
              <Text style={styles.spaceTreeTitle}>Move to Space</Text>
              <TouchableOpacity onPress={() => setMoveItemModalVisible(false)}>
                <Text style={styles.spaceTreeCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.spaceTreeScrollView}>
              <TouchableOpacity
                style={[
                  styles.spaceTreeItem,
                  !itemToMove?.spaceId && styles.spaceTreeItemCurrent,
                ]}
                onPress={() => handleMoveItem(null)}
              >
                <View style={styles.spaceTreeItemContent}>
                  <View style={styles.expandButtonPlaceholder} />
                  <Text style={styles.spaceTreeIcon}>🏠</Text>
                  <Text style={[styles.spaceTreeName, !itemToMove?.spaceId && styles.spaceTreeNameCurrent]}>
                    Home
                  </Text>
                  {!itemToMove?.spaceId && <Text style={styles.currentBadge}>(current)</Text>}
                </View>
              </TouchableOpacity>

              {buildSpaceTree().map(space => renderSpaceTreeItem(space, 0))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={moveSpaceModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setMoveSpaceModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.spaceTreeModal}>
            <View style={styles.spaceTreeHeader}>
              <Text style={styles.spaceTreeTitle}>Move Space</Text>
              <TouchableOpacity onPress={() => setMoveSpaceModalVisible(false)}>
                <Text style={styles.spaceTreeCloseButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.spaceTreeScrollView}>
              <TouchableOpacity
                style={[
                  styles.spaceTreeItem,
                  !spaceToMove?.parentSpaceId && styles.spaceTreeItemCurrent,
                ]}
                onPress={() => handleMoveSpace(null)}
              >
                <View style={styles.spaceTreeItemContent}>
                  <View style={styles.expandButtonPlaceholder} />
                  <Text style={styles.spaceTreeIcon}>🏠</Text>
                  <Text style={[styles.spaceTreeName, !spaceToMove?.parentSpaceId && styles.spaceTreeNameCurrent]}>
                    Home
                  </Text>
                  {!spaceToMove?.parentSpaceId && <Text style={styles.currentBadge}>(current)</Text>}
                </View>
              </TouchableOpacity>

              {buildSpaceTree().map(space => renderSpaceTreeItem(space, 0))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
});

export default SpacesItemsListPage;
