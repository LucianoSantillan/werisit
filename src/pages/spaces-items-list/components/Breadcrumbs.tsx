import { ItemIcon } from '../../../shared/components/EntityIcons';
import { forwardRef, useImperativeHandle } from 'react';
import { View, TouchableOpacity, Text, ScrollView, StyleSheet } from 'react-native';
import { observer } from '@legendapp/state/react';
import { useTranslation } from 'react-i18next';
import { useBreadcrumbNavigation, type BreadcrumbNavigationRef } from '../../../features/spaces/useBreadcrumbNavigation';
import { useTotalQuantity } from '../../../widgets/quantity-hooks';
import { colors } from '../../../shared/theme/colors';

interface BreadcrumbsProps {
  isSearching: boolean;
  onSearchClear: () => void;
  onSpaceIdChange: (spaceId: string | null) => void;
  currentSpaceId: string | null;
}

export interface BreadcrumbsRef extends BreadcrumbNavigationRef {
  resetBreadcrumbs: () => void;
}

const BreadcrumbsComponent = forwardRef<BreadcrumbsRef, BreadcrumbsProps>(
  function Breadcrumbs({ isSearching, onSearchClear, onSpaceIdChange, currentSpaceId }, ref) {
  // Use breadcrumb navigation hook - moved from NavigationSection
  const { breadcrumbs, navigateToSpace, navigateToBreadcrumb, resetBreadcrumbs } = useBreadcrumbNavigation({
    isSearching,
    onSearchClear,
    onSpaceIdChange,
    currentSpaceId,
  });

  const { t } = useTranslation();
  const totalQuantity = useTotalQuantity(currentSpaceId);

  // Expose methods to parent via ref
  useImperativeHandle(ref, () => ({
    navigateToSpace,
    resetBreadcrumbs,
  }));

  // Handle breadcrumb click - moved from NavigationSection
  const handleBreadcrumbClick = (index: number) => {
    navigateToBreadcrumb(index);
  };

  return (
    <View style={styles.breadcrumbContainer}>
      <View style={styles.breadcrumbRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.breadcrumbScroll}>
          {breadcrumbs.map((crumb, index) => (
            <View key={`${crumb.id}-${index}`} style={styles.breadcrumbItem}>
              <TouchableOpacity onPress={() => handleBreadcrumbClick(index)}>
                <Text style={[
                  styles.breadcrumbText,
                  index === breadcrumbs.length - 1 && styles.breadcrumbTextActive
                ]}>
                  {crumb.id === null ? t('spacesItemsList.homeName') : crumb.name}
                </Text>
              </TouchableOpacity>
              {index < breadcrumbs.length - 1 && (
                <Text style={styles.breadcrumbSeparator}> / </Text>
              )}
            </View>
          ))}
        </ScrollView>
        <View style={styles.itemCountBadge}>
          <ItemIcon style={[styles.itemCountIcon, { color: "#fff" }]} />
          <Text style={styles.itemCountText}>{totalQuantity}</Text>
        </View>
      </View>
    </View>
  );
});

export const Breadcrumbs = observer(BreadcrumbsComponent);

const styles = StyleSheet.create({
  breadcrumbContainer: {
    padding: 16,
    paddingBottom: 8,
    backgroundColor: colors.background,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbScroll: {
    flex: 1,
  },
  breadcrumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbText: {
    fontSize: 16,
    color: colors.textMuted,
  },
  breadcrumbTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  breadcrumbSeparator: {
    fontSize: 16,
    color: colors.textMuted,
  },
  itemCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
    minWidth: 24,
  },
  itemCountIcon: {
    fontSize: 11,
  },
  itemCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});
