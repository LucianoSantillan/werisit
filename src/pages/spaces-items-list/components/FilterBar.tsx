import { View, TouchableOpacity, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FilterType, OrderType, FilterScope } from '../../../features/spaces-items-list/useItemFiltersAndOrdering';
import { ListLayoutToggle } from './ListLayoutToggle';
import type { ListLayout } from '../../../shared/lib/list-layout';
import { styles } from './FilterBar.styles';

export interface FilterBarProps {
  filterType: FilterType;
  orderType: OrderType;
  filterScope: FilterScope;
  onFilterChange: (filter: FilterType) => void;
  onOrderChange: (order: OrderType) => void;
  onScopeChange: (scope: FilterScope) => void;
  layout: ListLayout;
  onLayoutChange: (layout: ListLayout) => void;
}

export function FilterBar({
  filterType,
  orderType,
  filterScope,
  onFilterChange,
  onOrderChange,
  onScopeChange,
  layout,
  onLayoutChange,
}: FilterBarProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        <View style={styles.filterSection}>
          <Text style={styles.sectionLabel}>{t('filterBar.filterLabel')}</Text>
          <TouchableOpacity
            style={[styles.filterButton, filterType === 'all' && styles.filterButtonActive]}
            onPress={() => onFilterChange('all')}
          >
            <Text style={[styles.filterButtonText, filterType === 'all' && styles.filterButtonTextActive]}>
              {t('filterBar.all')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filterType === 'retired' && styles.filterButtonActive]}
            onPress={() => onFilterChange('retired')}
          >
            <Text style={[styles.filterButtonText, filterType === 'retired' && styles.filterButtonTextActive]}>
              {t('filterBar.retired')}
            </Text>
          </TouchableOpacity>
          {/* Expired filter hidden temporarily — not working correctly */}
        </View>
        <ListLayoutToggle layout={layout} onChange={onLayoutChange} />
      </View>

      {/* Scope section - only shown when filter is retired or expired */}
      {filterType !== 'all' && (
        <View style={styles.scopeSection}>
          <Text style={styles.sectionLabel}>{t('filterBar.scopeLabel')}</Text>
          <TouchableOpacity
            style={[styles.scopeButton, filterScope === 'current' && styles.scopeButtonActive]}
            onPress={() => onScopeChange('current')}
          >
            <Text style={[styles.scopeButtonText, filterScope === 'current' && styles.scopeButtonTextActive]}>
              {t('filterBar.scopeCurrent')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scopeButton, filterScope === 'everywhere' && styles.scopeButtonActive]}
            onPress={() => onScopeChange('everywhere')}
          >
            <Text style={[styles.scopeButtonText, filterScope === 'everywhere' && styles.scopeButtonTextActive]}>
              {t('filterBar.scopeEverywhere')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Order-by-date filter hidden temporarily — not working correctly */}
    </View>
  );
}
