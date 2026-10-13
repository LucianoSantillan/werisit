import { View, TouchableOpacity, Text, Image, StyleSheet } from 'react-native';
import { observer } from '@legendapp/state/react';
import { useTranslation } from 'react-i18next';
import { StoredSpace } from '../../entities/space/spacesStore';
import { logger } from '../../shared/lib/file-logger';
import { useEffect } from 'react';
import { HighlightedText } from '../../shared/components/HighlightedText';
import { SpaceIcon, ItemIcon } from '../../shared/components/EntityIcons';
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
        <View style={styles.tab}>
          <Text style={styles.tabId}>{t('spaceCard.idLabel', { id: space.visibleId })}</Text>
          <View style={styles.tabDivider} />
          <ItemIcon style={styles.tabCountIcon} />
          <Text style={styles.tabCount}>{t('spaceCard.itemCountLabel', { count: itemCount })}</Text>
        </View>
        <View style={styles.cardRow}>
          {space.image ? (
            <TouchableOpacity onPress={() => onImagePress(space.image!.localUri)} activeOpacity={0.8}>
              <Image
                source={{ uri: space.image.localUri }}
                style={styles.squareImage}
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
          ) : (
            <View style={[styles.squareImage, styles.placeholder]}>
              <Text style={styles.placeholderText}>{space.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.cardContentRight}>
            <HighlightedText
              text={space.name}
              searchQuery={searchQuery}
              style={styles.spaceName}
            />
            {parentPath && (
              <View style={styles.parentPathContainer}>
                <SpaceIcon parent style={styles.parentPathIcon} />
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
    borderTopLeftRadius: 0,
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
  tab: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderBottomRightRadius: 10,
    marginTop: -16,
    marginLeft: -16,
    marginBottom: 12,
  },
  tabId: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  tabDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  tabCountIcon: {
    fontSize: 14,
    color: '#fff',
  },
  tabCount: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  squareImage: {
    width: 72,
    height: 72,
    borderRadius: 6,
    marginRight: 14,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  placeholderText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
  },
  cardContentRight: {
    flex: 1,
  },
  spaceName: {
    fontSize: 19,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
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
    color: colors.textMuted,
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
});
