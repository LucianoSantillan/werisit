import { SpaceIcon, ItemIcon } from '../../shared/components/EntityIcons';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { View, TouchableOpacity, Text, Image, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredItem } from '../../entities/item/itemsStore';
import type { ListLayout } from '../../shared/lib/list-layout';
import { ItemCardGrid } from './ItemCardGrid';
import { logItemImageError } from './logItemImageError';
import { LocationHierarchyModal } from '../location-hierarchy-modal/LocationHierarchyModal';
import { getLocationHierarchy } from '../../entities/space/location-helpers';
import { HighlightedText } from '../../shared/components/HighlightedText';
import i18n from '../../i18n';
import { colors } from '../../shared/theme/colors';

interface ItemCardProps {
  item: StoredItem;
  searchQuery?: string;
  onPress: (item: StoredItem) => void;
  onLongPress: (item: StoredItem) => void;
  onImagePress: (imageUri: string) => void;
  onOpenActions: (item: StoredItem) => void;
  onQuantityIncrement?: (item: StoredItem) => void;
  onQuantityDecrement?: (item: StoredItem) => void;
  spaceBreadcrumb?: string;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelection?: () => void;
  layout?: ListLayout;
}

export function ItemCard({ item, searchQuery = '', onPress, onLongPress, onImagePress, onOpenActions, onQuantityIncrement, onQuantityDecrement, spaceBreadcrumb, selectionMode = false, isSelected = false, onToggleSelection, layout = 'compact' }: ItemCardProps) {
  const { t } = useTranslation();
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

  const quantity = item.quantity ?? 0;
  const hasQuantityControls = !!onQuantityIncrement && !!onQuantityDecrement;

  // Get location hierarchy for modal
  const locationPath = getLocationHierarchy(item);

  const isLarge = layout === 'large';

  if (layout === 'grid') {
    return (
      <>
        <ItemCardGrid
          item={item}
          searchQuery={searchQuery}
          onPress={onPress}
          onLongPress={onLongPress}
          onImagePress={onImagePress}
          onOpenActions={onOpenActions}
          onQuantityIncrement={onQuantityIncrement}
          onQuantityDecrement={onQuantityDecrement}
          onShowLocation={() => setLocationModalVisible(true)}
          spaceBreadcrumb={spaceBreadcrumb}
          selectionMode={selectionMode}
          isSelected={isSelected}
          onToggleSelection={onToggleSelection}
        />
        <LocationHierarchyModal
          visible={locationModalVisible}
          onClose={() => setLocationModalVisible(false)}
          locationPath={locationPath}
          itemName={item.name}
        />
      </>
    );
  }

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
          {item.images && item.images.length > 0 ? (
            <TouchableOpacity onPress={() => onImagePress(item.images![0].localUri)}>
              <Image
                source={{ uri: item.images[0].localUri }}
                style={isLarge ? styles.largeImage : styles.circleImage}
                onError={(error) => logItemImageError(item, error)}
              />
            </TouchableOpacity>
          ) : isLarge ? (
            <View style={[styles.largeImage, styles.largePlaceholder]}>
              <ItemIcon style={styles.largePlaceholderIcon} />
            </View>
          ) : null}
          <View style={styles.cardContentRight}>
            <View style={styles.itemHeader}>
              <HighlightedText
                text={item.name}
                searchQuery={searchQuery}
                style={[styles.itemName, item.retired && styles.itemNameRetired]}
              />
              {!selectionMode && (
                <TouchableOpacity
                  style={styles.kebabButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onOpenActions(item);
                  }}
                >
                  <Text style={styles.kebabButtonText}>⋮</Text>
                </TouchableOpacity>
              )}
            </View>
            {spaceBreadcrumb && (
              <View style={styles.breadcrumbContainer}>
                <SpaceIcon style={styles.breadcrumbIcon} />
                <Text style={styles.breadcrumbText}>{spaceBreadcrumb}</Text>
              </View>
            )}
            {item.description && (
              <Text style={styles.itemDescription}>{item.description}</Text>
            )}
            <Text style={styles.itemDate}>
              {t('itemCard.createdLabel', { date: new Date(item.createdAt).toLocaleDateString(i18n.language) })}
            </Text>
            {formattedDeletableDate && (
              <Text style={styles.itemDeletableDate}>
                {t('itemCard.deletableLabel', { date: formattedDeletableDate })}
              </Text>
            )}
            {(hasQuantityControls || item.spaceId) && (
              <View style={styles.cardFooter}>
                {hasQuantityControls && (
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
                {item.spaceId && (
                  <TouchableOpacity
                    style={styles.locationButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      setLocationModalVisible(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.primary} />
                    <Text style={styles.locationButtonText}>{t('itemCard.whereIsIt')}</Text>
                  </TouchableOpacity>
                )}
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
    backgroundColor: colors.surface,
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
  cardFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    height: 40,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  locationButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  itemContent: {
    padding: 14,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  itemNameRetired: {
    color: colors.textMuted,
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
    color: colors.textMuted,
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
    color: colors.textMuted,
    marginBottom: 4,
  },
  itemDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  itemDeletableDate: {
    fontSize: 12,
    color: colors.warning,
    marginTop: 2,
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
    resizeMode: 'cover',
  },
  largeImage: {
    width: 112,
    height: 112,
    borderRadius: 10,
    marginRight: 14,
    resizeMode: 'cover',
  },
  largePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  largePlaceholderIcon: {
    fontSize: 40,
    color: colors.primary,
  },
  cardContentRight: {
    flex: 1,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quantityControlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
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
    color: colors.textPrimary,
    minWidth: 30,
    textAlign: 'center',
  },
  kebabButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  kebabButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMuted,
  },
  itemCardSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  itemCardUnselected: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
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
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxIcon: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
