import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View, TouchableOpacity, Text, Image, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { StoredItem } from '../../entities/item/itemsStore';
import { ItemIcon, SpaceIcon } from '../../shared/components/EntityIcons';
import { HighlightedText } from '../../shared/components/HighlightedText';
import { colors } from '../../shared/theme/colors';
import { logItemImageError } from './logItemImageError';

export interface ItemCardGridProps {
  item: StoredItem;
  searchQuery: string;
  onPress: (item: StoredItem) => void;
  onLongPress: (item: StoredItem) => void;
  onImagePress: (imageUri: string) => void;
  onOpenActions: (item: StoredItem) => void;
  onQuantityIncrement?: (item: StoredItem) => void;
  onQuantityDecrement?: (item: StoredItem) => void;
  onShowLocation: () => void;
  spaceBreadcrumb?: string;
  selectionMode: boolean;
  isSelected: boolean;
  onToggleSelection?: () => void;
}

/** Grid layout: large image on top, name and compact controls below. */
export function ItemCardGrid({
  item,
  searchQuery,
  onPress,
  onLongPress,
  onImagePress,
  onOpenActions,
  onQuantityIncrement,
  onQuantityDecrement,
  onShowLocation,
  spaceBreadcrumb,
  selectionMode,
  isSelected,
  onToggleSelection,
}: ItemCardGridProps) {
  const { t } = useTranslation();
  const quantity = item.quantity ?? 0;
  const hasQuantityControls = !!onQuantityIncrement && !!onQuantityDecrement;
  const firstImage = item.images && item.images.length > 0 ? item.images[0] : undefined;

  return (
    <View
      style={[
        styles.card,
        selectionMode && !isSelected && styles.cardUnselected,
        isSelected && styles.cardSelected,
      ]}
    >
      <TouchableOpacity
        onPress={() => onPress(item)}
        onLongPress={() => onLongPress(item)}
        activeOpacity={0.7}
      >
        <View>
          {firstImage ? (
            <TouchableOpacity onPress={() => onImagePress(firstImage.localUri)} activeOpacity={0.8}>
              <Image
                source={{ uri: firstImage.localUri }}
                style={styles.image}
                onError={(error) => logItemImageError(item, error)}
              />
            </TouchableOpacity>
          ) : (
            <View style={[styles.image, styles.placeholder]}>
              <ItemIcon style={styles.placeholderIcon} />
            </View>
          )}

          {selectionMode ? (
            <TouchableOpacity
              style={styles.overlayTopLeft}
              onPress={(e) => {
                e.stopPropagation();
                onToggleSelection?.();
              }}
            >
              <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                {isSelected && <Text style={styles.checkboxIcon}>✓</Text>}
              </View>
            </TouchableOpacity>
          ) : (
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

          {item.retired && (
            <View style={styles.retiredBadge}>
              <Text style={styles.retiredBadgeText}>📤</Text>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <HighlightedText
            text={item.name}
            searchQuery={searchQuery}
            numberOfLines={2}
            style={[styles.name, item.retired && styles.nameRetired]}
          />
          {spaceBreadcrumb && (
            <View style={styles.breadcrumb}>
              <SpaceIcon style={styles.breadcrumbIcon} />
              <Text style={styles.breadcrumbText} numberOfLines={1}>{spaceBreadcrumb}</Text>
            </View>
          )}
          {(hasQuantityControls || item.spaceId) && (
            <View style={styles.footer}>
              {hasQuantityControls && (
                <View style={styles.quantityControls}>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      onQuantityDecrement(item);
                    }}
                  >
                    <Text style={styles.quantityButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text style={styles.quantityValue}>{quantity}</Text>
                  <TouchableOpacity
                    style={styles.quantityButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      onQuantityIncrement(item);
                    }}
                  >
                    <Text style={styles.quantityButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              )}
              {item.spaceId && (
                <TouchableOpacity
                  style={styles.locationButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    onShowLocation();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('itemCard.whereIsIt')}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
    overflow: 'hidden',
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  cardUnselected: {
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    aspectRatio: 1,
    resizeMode: 'cover',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  placeholderIcon: {
    fontSize: 44,
    color: colors.primary,
  },
  overlayTopLeft: {
    position: 'absolute',
    top: 6,
    left: 6,
    padding: 2,
  },
  kebabButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kebabButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  retiredBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  retiredBadgeText: {
    fontSize: 14,
  },
  body: {
    padding: 10,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  nameRetired: {
    color: colors.textMuted,
  },
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  breadcrumbIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  breadcrumbText: {
    flex: 1,
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 6,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
    lineHeight: 18,
  },
  quantityValue: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
    minWidth: 20,
    textAlign: 'center',
  },
  locationButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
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
