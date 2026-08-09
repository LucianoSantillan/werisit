import { View, TouchableOpacity, Text, Image, StyleSheet } from 'react-native';
import { observer } from '@legendapp/state/react';
import { useTranslation } from 'react-i18next';
import { StoredSpace } from '../../features/spaces/spacesStore';
import { logger } from '../../shared/lib/file-logger';
import { useEffect } from 'react';
import { HighlightedText } from '../../shared/components/HighlightedText';
import { useItemCount } from '../quantity-hooks';
import i18n from '../../i18n';
import { colors } from '../../shared/theme/colors';

interface SpaceCardProps {
  space: StoredSpace;
  searchQuery?: string;
  onPress: (space: StoredSpace) => void;
  onLongPress: (space: StoredSpace) => void;
  onImagePress: (imageUri: string) => void;
  parentPath?: string;
}

export const SpaceCard = observer(function SpaceCard({ space, searchQuery = '', onPress, onLongPress, onImagePress, parentPath }: SpaceCardProps) {
  const { t } = useTranslation();
  const itemCount = useItemCount(space.id);

  useEffect(() => {
    logger.info('[SpaceCard] Rendering space card', {
      spaceId: space.id,
      visibleId: space.visibleId,
      name: space.name,
      hasImage: !!space.image,
      imageUri: space.image?.localUri,
    });
  }, [space.id, space.image]);

  return (
    <View style={styles.spaceCard}>
      <TouchableOpacity
        style={styles.spaceContent}
        onPress={() => onPress(space)}
        onLongPress={() => onLongPress(space)}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          {space.image && (
            <TouchableOpacity onPress={() => onImagePress(space.image!.localUri)}>
              <Image
                source={{ uri: space.image.localUri }}
                style={styles.circleImage}
                onError={(error) => {
                  const errorMessage = error.nativeEvent.error?.toString() || '';

                  logger.error('[SpaceCard] Image failed to load', {
                    spaceId: space.id,
                    visibleId: space.visibleId,
                    imageUri: space.image?.localUri,
                    error: errorMessage,
                  });

                  // If image has a downloadUrl, it may exist on another device
                  // and will be downloaded by the image sync service — don't remove it.
                }}
                onLoad={() => {
                  logger.info('[SpaceCard] Image loaded successfully', {
                    spaceId: space.id,
                    visibleId: space.visibleId,
                    imageUri: space.image?.localUri,
                  });
                }}
              />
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
              <HighlightedText
                text={space.name}
                searchQuery={searchQuery}
                style={styles.spaceName}
              />
              <View style={styles.itemCountBadge}>
                <Text style={styles.itemCountText}>{itemCount}</Text>
              </View>
            </View>
            {parentPath && (
              <View style={styles.parentPathContainer}>
                <Text style={styles.parentPathIcon}>📂</Text>
                <Text style={styles.parentPathText}>{t('spaceCard.parentPathLabel', { path: parentPath })}</Text>
              </View>
            )}
            <Text style={styles.spaceDate}>
              {new Date(space.createdAt).toLocaleDateString(i18n.language)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  spaceCard: {
    backgroundColor: colors.surface,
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
    borderColor: colors.primary,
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
    backgroundColor: colors.primary,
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
    color: colors.textPrimary,
    flex: 1,
  },
  parentPathContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 6,
  },
  parentPathIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  parentPathText: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  spaceDate: {
    fontSize: 12,
    color: colors.textMuted,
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
  itemCountBadge: {
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
    minWidth: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  itemCountText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
});
