import { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import type { StoredItem } from '../../../entities/item/itemsStore';
import { getLocationHierarchy, getLocationBreadcrumb } from '../../../entities/space/location-helpers';
import { LocationHierarchyModal } from '../../../widgets/location-hierarchy-modal/LocationHierarchyModal';
import { colors } from '../../../shared/theme/colors';

interface RecentItemRowProps {
  item: StoredItem;
  onPress: (item: StoredItem) => void;
}

/** Compact one-line summary of an item: thumbnail, name, where it lives, and the "where is it?" shortcut. */
export function RecentItemRow({ item, onPress }: RecentItemRowProps) {
  const { t } = useTranslation();
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const imageUri = item.images?.[0]?.localUri;
  const location = getLocationBreadcrumb(item);

  return (
    <TouchableOpacity style={styles.row} onPress={() => onPress(item)} activeOpacity={0.7}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbPlaceholder]}>
          <Text style={styles.thumbInitial}>{item.name.charAt(0).toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        {location ? <Text style={styles.location} numberOfLines={1}>{location}</Text> : null}
      </View>
      {item.spaceId ? (
        <TouchableOpacity
          style={styles.locationButton}
          onPress={() => setLocationModalVisible(true)}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="map-marker-outline" size={18} color={colors.primary} />
          <Text style={styles.locationButtonText}>{t('itemCard.whereIsIt')}</Text>
        </TouchableOpacity>
      ) : null}
      <LocationHierarchyModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        locationPath={getLocationHierarchy(item)}
        itemName={item.name}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingVertical: 8,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 24,
    resizeMode: 'cover',
  },
  thumbPlaceholder: {
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  location: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
});
