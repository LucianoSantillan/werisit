import { JSX, useState } from 'react';
import {
  StyleSheet,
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
  Dimensions,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Item, Space } from '@fordevreason/shared';
import { observer } from '@legendapp/state/react';
import { itemsStore$, itemsStoreHelpers, StoredItem } from '../../store/itemsStore';
import { spacesStore$, spacesStoreHelpers, StoredSpace } from '../../store/spacesStore';
import { analyzeImageForItem } from '../../services/openai';
import * as ImageManipulator from 'expo-image-manipulator';

const SpacesItemsListPage = observer(function SpacesItemsListPage() {
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [spaceModalVisible, setSpaceModalVisible] = useState(false);
  const [editSpaceModalVisible, setEditSpaceModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [retired, setRetired] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<StoredItem | null>(null);
  const [editingSpace, setEditingSpace] = useState<StoredSpace | null>(null);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{ id: string | null; name: string }>>([
    { id: null, name: 'Home' }
  ]);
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

  const isSearching = searchQuery.trim().length > 0;

  // Filter spaces - global search when searching, hierarchical when not
  const filteredSpaces = Object.values(spaces).filter((space) => {
    // Exclude deleted spaces
    if (space.deletedAt) return false;

    if (isSearching) {
      // Global search - search all spaces regardless of hierarchy
      const query = searchQuery.toLowerCase();
      const nameMatch = space.name.toLowerCase().includes(query);
      const idMatch = space.visibleId.toLowerCase().includes(query);
      return nameMatch || idMatch;
    } else {
      // Hierarchical navigation - show only spaces in current location
      if (currentSpaceId === null) {
        // At root level, show only spaces without a parent
        return !space.parentSpaceId;
      } else {
        // Inside a space, show only direct children
        return space.parentSpaceId === currentSpaceId;
      }
    }
  });

  // Filter items - global search when searching, hierarchical when not
  const filteredItems = Object.values(items).filter((item) => {
    // Exclude deleted items
    if (item.deletedAt) return false;

    if (isSearching) {
      // Global search - search all items regardless of location
      const query = searchQuery.toLowerCase();
      const nameMatch = item.name.toLowerCase().includes(query);
      const descriptionMatch = item.description?.toLowerCase().includes(query) || false;
      const tagsMatch = item.tags?.some(tag => tag.toLowerCase().includes(query)) || false;
      return nameMatch || descriptionMatch || tagsMatch;
    } else {
      // Hierarchical navigation - show only items in current space
      if (currentSpaceId === null) {
        // At root level, show only items without a space
        return !item.spaceId;
      } else {
        // Inside a space, show only items in this space
        return item.spaceId === currentSpaceId;
      }
    }
  });

  // Combine spaces and items for display (spaces first, then items)
  const combinedData = [
    ...filteredSpaces.map(space => ({ type: 'space' as const, data: space })),
    ...filteredItems.map(item => ({ type: 'item' as const, data: item })),
  ];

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
    setEditModalVisible(true);
  };

  const handleSave = async () => {
    console.log('[handleSave] Starting save with state:', { name, description, imageUrl, tags, tagsLength: tags.length });

    // Validate item before saving
    const images = imageUrl ? [imageUrl] : undefined;
    const itemParams = {
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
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
      };

      console.log('[handleSave] Saving item to store:', itemToSave);

      // Save to Legend store (offline-first local storage)
      itemsStoreHelpers.addItem(itemToSave);

      Alert.alert('Success', 'Item saved locally!');

      // Reset form and close modal
      setModalVisible(false);
      setName('');
      setDescription('');
      setImageUrl('');
      setTags([]);
      setTagInput('');
    } catch (error) {
      Alert.alert('Error', 'Failed to create item');
      console.error('Error creating item:', error);
    }
  };

  const handleCancel = () => {
    setModalVisible(false);
    setName('');
    setDescription('');
    setImageUrl('');
    setTags([]);
    setTagInput('');
  };

  const handleUpdate = async () => {
    if (!editingItem) return;

    // Validate item before updating
    const images = imageUrl ? [imageUrl] : undefined;
    const validationResult = await Item.validate({
      name,
      description: description || undefined,
      images,
      tags: tags.length > 0 ? tags : undefined,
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
        retired,
      };
      console.log('[handleUpdate] Update payload:', updates);

      // Update the item in the store
      itemsStoreHelpers.updateItem(editingItem.id, updates);

      console.log('[handleUpdate] Item updated in store');

      Alert.alert('Success', 'Item updated successfully!');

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
    setImageUrl('');
    setTags([]);
    setTagInput('');
    setRetired(false);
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
            Alert.alert('Success', 'Item deleted successfully!');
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

      Alert.alert('Success', 'Space saved locally!');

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
    setImageUrl('');
  };

  const handleNavigateToSpace = (space: StoredSpace) => {
    // If searching, build the full breadcrumb path from root to this space
    if (isSearching) {
      const buildBreadcrumbPath = (spaceId: string): Array<{ id: string; name: string }> => {
        const currentSpace = spaces[spaceId];
        if (!currentSpace) return [];

        if (!currentSpace.parentSpaceId) {
          // This is a root space
          return [{ id: currentSpace.id, name: currentSpace.name }];
        }

        // Recursively build path from parent
        const parentPath = buildBreadcrumbPath(currentSpace.parentSpaceId);
        return [...parentPath, { id: currentSpace.id, name: currentSpace.name }];
      };

      const path = buildBreadcrumbPath(space.id);
      setBreadcrumbs([{ id: null, name: 'Home' }, ...path]);
      setCurrentSpaceId(space.id);
      setSearchQuery(''); // Clear search when navigating
    } else {
      // Normal navigation - just add to current breadcrumbs
      setCurrentSpaceId(space.id);
      setBreadcrumbs([...breadcrumbs, { id: space.id, name: space.name }]);
    }
  };

  const handleBreadcrumbPress = (index: number) => {
    const crumb = breadcrumbs[index];
    setCurrentSpaceId(crumb.id);
    setBreadcrumbs(breadcrumbs.slice(0, index + 1));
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

      Alert.alert('Success', 'Space updated successfully!');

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
    setImageUrl('');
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

            Alert.alert('Success', 'Space and its contents deleted successfully!');
          },
        },
      ]
    );
  };

  /**
   * Compress and resize image for storage and AI analysis
   * Reduces storage space and OpenAI API costs
   */
  const compressImage = async (uri: string): Promise<string> => {
    try {
      console.log('[compressImage] Original image URI:', uri);

      // Resize to 512px to save storage and reduce AI costs
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 512 } }], // Height auto-calculated
        {
          format: ImageManipulator.SaveFormat.JPEG,
          compress: 0.7,
        }
      );

      console.log('[compressImage] Compressed image:', {
        uri: result.uri,
        width: result.width,
        height: result.height,
      });

      return result.uri;
    } catch (error) {
      console.error('[compressImage] Error compressing image:', error);
      // If compression fails, return original URI
      return uri;
    }
  };

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera roll is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      // Compress image to reduce storage and AI costs
      const compressedImage = await compressImage(result.assets[0].uri);
      setImageUrl(compressedImage);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      // Compress image to reduce storage and AI costs
      const compressedImage = await compressImage(result.assets[0].uri);
      setImageUrl(compressedImage);
    }
  };

  const clearImage = () => {
    setImageUrl('');
  };

  const handlePhotoPress = () => {
    Alert.alert(
      'Select Photo',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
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

    Alert.alert('Success', `Item moved to ${targetSpaceId ? spaces[targetSpaceId]?.name : 'Home'}!`);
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

    Alert.alert('Success', `Space moved to ${targetSpaceId ? spaces[targetSpaceId]?.name : 'Home'}!`);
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
    <View style={styles.spaceCard}>
      <TouchableOpacity
        style={styles.spaceContent}
        onPress={() => handleNavigateToSpace(space)}
        onLongPress={() => handleSpaceLongPress(space)}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          {space.image && (
            <TouchableOpacity onPress={() => setFullScreenImageUrl(space.image || null)}>
              <Image source={{ uri: space.image }} style={styles.circleImage} />
            </TouchableOpacity>
          )}
          <View style={styles.cardContentRight}>
            <View style={styles.spaceHeader}>
              <View style={styles.spaceHeaderLeft}>
                <Text style={styles.spaceIcon}>📁</Text>
                <View style={styles.spaceIdBadge}>
                  <Text style={styles.spaceIdText}>{space.visibleId}</Text>
                </View>
              </View>
              <Text style={styles.spaceName}>{space.name}</Text>
            </View>
            <Text style={styles.spaceDate}>
              {new Date(space.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.itemActions}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteSpace(space)}
          activeOpacity={0.7}
        >
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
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
      const newState = !selectedItem.retired;
      Alert.alert('Success', `Item marked as ${newState ? 'retired/taken' : 'active'}!`);
    } else if (action === 'delete') {
      handleDeletePress(selectedItem);
    }

    setSelectedItem(null);
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.itemCard}>
      {item.retired && (
        <View style={styles.retiredBadge}>
          <Text style={styles.retiredBadgeText}>📤</Text>
        </View>
      )}
      <TouchableOpacity
        style={styles.itemContent}
        onPress={() => handleEditPress(item)}
        onLongPress={() => handleItemLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          {item.images && item.images.length > 0 && (
            <TouchableOpacity onPress={() => setFullScreenImageUrl(item.images[0])}>
              <Image source={{ uri: item.images[0] }} style={styles.circleImage} />
            </TouchableOpacity>
          )}
          <View style={styles.cardContentRight}>
            <View style={styles.itemHeader}>
              <Text style={[styles.itemName, item.retired && styles.itemNameRetired]}>{item.name}</Text>
              <Text style={styles.editIcon}>✎</Text>
            </View>
            {item.description && (
              <Text style={styles.itemDescription}>{item.description}</Text>
            )}
            {item.tags && item.tags.length > 0 && (
              <View style={styles.itemTagsContainer}>
                {item.tags.map((tag: string, index: number) => (
                  <View key={index} style={styles.itemTag}>
                    <Text style={styles.itemTagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.itemDate}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
      <View style={styles.itemActions}>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeletePress(item)}
          activeOpacity={0.7}
        >
          <Text style={styles.deleteButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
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
                <TouchableOpacity onPress={() => handleBreadcrumbPress(index)}>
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
              setCurrentSpaceId(null);
              setBreadcrumbs([{ id: null, name: 'Home' }]);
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

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCancel}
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
                    onPress={handlePhotoPress}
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

      <Modal
        visible={editModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleEditCancel}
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
                    onPress={handlePhotoPress}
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

      <Modal
        visible={editSpaceModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleEditSpaceCancel}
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
                    onPress={handlePhotoPress}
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

      <Modal
        visible={spaceModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleSpaceCancel}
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
                    onPress={handlePhotoPress}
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

      <Modal
        visible={itemActionsModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setItemActionsModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.itemActionsOverlay}
          activeOpacity={1}
          onPress={() => {
            setItemActionsModalVisible(false);
            setSelectedItem(null);
          }}
        >
          <View style={styles.itemActionsMenu}>
            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleItemAction('edit')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>✎</Text>
              <Text style={styles.itemActionText}>Edit</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleItemAction('move')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>📁</Text>
              <Text style={styles.itemActionText}>Move to Space</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleItemAction('retire')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>{selectedItem?.retired ? '↩' : '📤'}</Text>
              <Text style={styles.itemActionText}>
                {selectedItem?.retired ? 'Mark as Active' : 'Mark as Retired'}
              </Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={[styles.itemActionButton, styles.itemActionButtonDanger]}
              onPress={() => handleItemAction('delete')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIconDanger}>🗑</Text>
              <Text style={styles.itemActionTextDanger}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={spaceActionsModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSpaceActionsModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.itemActionsOverlay}
          activeOpacity={1}
          onPress={() => {
            setSpaceActionsModalVisible(false);
            setSelectedSpace(null);
          }}
        >
          <View style={styles.itemActionsMenu}>
            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleSpaceAction('edit')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>✎</Text>
              <Text style={styles.itemActionText}>Edit</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={styles.itemActionButton}
              onPress={() => handleSpaceAction('move')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIcon}>📁</Text>
              <Text style={styles.itemActionText}>Move to Space</Text>
            </TouchableOpacity>

            <View style={styles.itemActionDivider} />

            <TouchableOpacity
              style={[styles.itemActionButton, styles.itemActionButtonDanger]}
              onPress={() => handleSpaceAction('delete')}
              activeOpacity={0.7}
            >
              <Text style={styles.itemActionIconDanger}>🗑</Text>
              <Text style={styles.itemActionTextDanger}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  breadcrumbContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    maxHeight: 50,
  },
  breadcrumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbText: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  breadcrumbTextActive: {
    color: '#333',
    fontWeight: '600',
  },
  breadcrumbSeparator: {
    fontSize: 14,
    color: '#999',
    marginHorizontal: 4,
  },
  searchContainer: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#f8f9fa',
  },
  clearSearchButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSearchText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  floatingButton: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buttonText: {
    fontSize: 32,
    color: '#fff',
    fontWeight: '300',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  scrollView: {
    maxHeight: '70%',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fff',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  photoButton: {
    borderWidth: 2,
    borderColor: '#2196F3',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  photoButtonText: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '600',
  },
  imagePreview: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  clearImageButton: {
    marginTop: 8,
    padding: 8,
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  clearImageText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    backgroundColor: '#2196F3',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#999',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bbb',
  },
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    overflow: 'hidden',
  },
  itemContent: {
    padding: 16,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  itemNameRetired: {
    color: '#999',
  },
  editIcon: {
    fontSize: 18,
    color: '#2196F3',
    marginLeft: 8,
  },
  retiredBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 152, 0, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    zIndex: 1,
  },
  retiredBadgeText: {
    fontSize: 14,
  },
  itemDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  itemDate: {
    fontSize: 12,
    color: '#999',
  },
  itemActions: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#fafafa',
  },
  deleteButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ff4444',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ff4444',
  },
  actionMenuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingRight: 20,
    paddingBottom: 90,
  },
  actionMenu: {
    backgroundColor: '#fff',
    borderRadius: 12,
    minWidth: 180,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    overflow: 'hidden',
  },
  actionMenuItem: {
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  actionMenuText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2196F3',
  },
  actionMenuDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  spaceCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#2196F3',
  },
  spaceContent: {
    padding: 16,
  },
  spaceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  spaceHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  spaceIdBadge: {
    backgroundColor: '#2196F3',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 12,
  },
  spaceIdText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  spaceName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  spaceDate: {
    fontSize: 12,
    color: '#999',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  cardContentRight: {
    flex: 1,
  },
  fullScreenImageModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '600',
  },
  aiHelperButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiHelperText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagInput: {
    flex: 1,
  },
  addTagButton: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTagButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '300',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  tagText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '500',
  },
  tagRemove: {
    fontSize: 16,
    color: '#1976D2',
    fontWeight: '600',
  },
  itemTagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
    marginBottom: 4,
  },
  itemTag: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  itemTagText: {
    fontSize: 11,
    color: '#1976D2',
    fontWeight: '500',
  },
  spaceTreeModal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    marginTop: 'auto',
    width: '100%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  spaceTreeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  spaceTreeTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  spaceTreeCloseButton: {
    fontSize: 28,
    color: '#666',
    fontWeight: '300',
  },
  spaceTreeScrollView: {
    maxHeight: '100%',
  },
  spaceTreeItem: {
    paddingVertical: 12,
    paddingRight: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  spaceTreeItemCurrent: {
    backgroundColor: '#f5f5f5',
    opacity: 0.6,
  },
  spaceTreeItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expandButton: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 4,
  },
  expandButtonPlaceholder: {
    width: 24,
    height: 24,
    marginRight: 4,
  },
  expandIcon: {
    fontSize: 12,
    color: '#666',
  },
  spaceTreeIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  spaceTreeName: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  spaceTreeNameCurrent: {
    color: '#999',
  },
  currentBadge: {
    fontSize: 12,
    color: '#999',
    fontStyle: 'italic',
    marginLeft: 8,
  },
  itemActionsOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  itemActionsMenu: {
    backgroundColor: '#fff',
    borderRadius: 12,
    minWidth: 200,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  itemActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 12,
  },
  itemActionButtonDanger: {
    // No special background, just text color change
  },
  itemActionIcon: {
    fontSize: 20,
  },
  itemActionIconDanger: {
    fontSize: 20,
  },
  itemActionText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  itemActionTextDanger: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ff4444',
  },
  itemActionDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLabelContainer: {
    flex: 1,
    marginRight: 16,
  },
  switchDescription: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
});
