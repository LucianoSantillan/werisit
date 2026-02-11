import { useState } from 'react';
import { View, TouchableOpacity, Text, Image, StyleSheet } from 'react-native';
import { StoredItem, itemsStoreHelpers } from '../../features/items/itemsStore';
import { logger } from '../../shared/lib/file-logger';
import { LocationHierarchyModal } from '../location-hierarchy-modal/LocationHierarchyModal';
import { getLocationHierarchy } from '../../shared/lib/location-helpers';
import { HighlightedText } from '../../shared/components/HighlightedText';

interface ItemCardProps {
  item: StoredItem;
  searchQuery?: string;
  onPress: (item: StoredItem) => void;
  onLongPress: (item: StoredItem) => void;
  onImagePress: (imageUri: string) => void;
  onQuantityIncrement?: (item: StoredItem) => void;
  onQuantityDecrement?: (item: StoredItem) => void;
  spaceBreadcrumb?: string;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
}

export function ItemCard({ item, searchQuery = '', onPress, onLongPress, onImagePress, onQuantityIncrement, onQuantityDecrement, spaceBreadcrumb, selectionMode = false, isSelected = false, onToggleSelection }: ItemCardProps) {
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  // Format deletableDate to dd/mm/yy
  const formatDeletableDate = (date: string | Date | undefined): string | null => {
    if (!date) return null;

    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return null;

    const day = dateObj.getDate().toString().padStart(2, '0');
    const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
    const year = dateObj.getFullYear().toString().slice(-2);

    return `${day}/${month}/${year}`;
  };

  const formattedDeletableDate = formatDeletableDate(item.deletableDate);

  // Determine quantity badge style
  const quantity = item.quantity ?? 0;
  const isOutOfStock = quantity === 0;
  const isLowStock = quantity > 0 && quantity <= 5;

  // Get location hierarchy for modal
  const locationPath = getLocationHierarchy(item);

  return (
    <View style={[
      styles.itemCard,
      selectionMode && !isSelected && styles.itemCardUnselected,
      isSelected && styles.itemCardSelected
    ]}>
      {item.retired && (
        <View style={styles.retiredBadge}>
          <Text style={styles.retiredBadgeText}>📤</Text>
        </View>
      )}

      {item.spaceId && (
        <TouchableOpacity
          style={styles.locationButton}
          onPress={(e) => {
            e.stopPropagation();
            setLocationModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.locationButtonIcon}>📍</Text>
          <Text style={styles.locationButtonText}>View Location</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.itemContent}
        onPress={() => onPress(item)}
        onLongPress={() => onLongPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          {selectionMode && (
            <TouchableOpacity
              style={styles.checkboxContainer}
              onPress={(e) => {
                e.stopPropagation();
                onToggleSelection?.();
              }}
            >
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Text style={styles.checkboxIcon}>✓</Text>}
              </View>
            </TouchableOpacity>
          )}
          {item.images && item.images.length > 0 && (
            <TouchableOpacity onPress={() => onImagePress(item.images![0].localUri)}>
              <Image
                source={{ uri: item.images[0].localUri }}
                style={styles.circleImage}
                onError={(error) => {
                  const errorMessage = error.nativeEvent.error?.toString() || '';
                  const isFileNotFound = errorMessage.includes('ENOENT') || errorMessage.includes('No such file or directory');

                  logger.error('[ItemCard] Image failed to load', {
                    itemId: item.id,
                    itemName: item.name,
                    imageUri: item.images![0].localUri,
                    error: errorMessage,
                    isFileNotFound,
                  });

                  // Only remove the image if the file doesn't exist (not for temporary errors)
                  if (isFileNotFound) {
                    logger.info('[ItemCard] Removing missing image from database', {
                      itemId: item.id,
                      itemName: item.name,
                    });

                    // Remove the broken image from the images array
                    const updatedImages = item.images!.filter((_, index) => index !== 0);
                    itemsStoreHelpers.updateItem(item.id, {
                      images: updatedImages.length > 0 ? updatedImages : undefined,
                    });
                  }
                }}
              />
            </TouchableOpacity>
          )}
          <View style={styles.cardContentRight}>
            <View style={styles.itemHeader}>
              <HighlightedText
                text={item.name}
                searchQuery={searchQuery}
                style={[styles.itemName, item.retired && styles.itemNameRetired]}
              />
              <View style={[
                styles.quantityBadge,
                isOutOfStock && styles.quantityBadgeOutOfStock,
                isLowStock && styles.quantityBadgeLowStock,
              ]}>
                <Text style={styles.quantityBadgeText}>
                  {isOutOfStock ? 'Out of Stock' : `Qty: ${quantity}`}
                </Text>
              </View>
              <Text style={styles.editIcon}>✎</Text>
            </View>
            {spaceBreadcrumb && (
              <View style={styles.breadcrumbContainer}>
                <Text style={styles.breadcrumbIcon}>📁</Text>
                <Text style={styles.breadcrumbText}>{spaceBreadcrumb}</Text>
              </View>
            )}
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
              Created: {new Date(item.createdAt).toLocaleDateString()}
            </Text>
            {formattedDeletableDate && (
              <Text style={styles.itemDeletableDate}>
                Deletable: {formattedDeletableDate}
              </Text>
            )}
            {onQuantityIncrement && onQuantityDecrement && (
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  style={styles.quantityControlButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onQuantityDecrement(item);
                  }}
                >
                  <Text style={styles.quantityControlButtonText}>-</Text>
                </TouchableOpacity>
                <Text style={styles.quantityValue}>{quantity}</Text>
                <TouchableOpacity
                  style={styles.quantityControlButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onQuantityIncrement(item);
                  }}
                >
                  <Text style={styles.quantityControlButtonText}>+</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <LocationHierarchyModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        locationPath={locationPath}
        itemName={item.name}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 0,
    borderColor: 'transparent',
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
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2196F3',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 8,
  },
  locationButtonIcon: {
    fontSize: 16,
  },
  locationButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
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
  breadcrumbContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  breadcrumbIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  breadcrumbText: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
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
  itemDeletableDate: {
    fontSize: 12,
    color: '#ff9800',
    marginTop: 2,
    fontWeight: '500',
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
  quantityBadge: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginHorizontal: 8,
  },
  quantityBadgeLowStock: {
    backgroundColor: '#FF9800',
  },
  quantityBadgeOutOfStock: {
    backgroundColor: '#f44336',
  },
  quantityBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  quantityControlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityControlButtonText: {
    fontSize: 20,
    color: '#fff',
    fontWeight: '600',
    lineHeight: 20,
  },
  quantityValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    minWidth: 30,
    textAlign: 'center',
  },
  itemCardSelected: {
    borderWidth: 2,
    borderColor: '#2196F3',
    backgroundColor: '#E3F2FD',
  },
  itemCardUnselected: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  checkboxContainer: {
    marginRight: 12,
    padding: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#ccc',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
  },
  checkboxIcon: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
