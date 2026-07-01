import { View, TouchableOpacity, Text } from 'react-native';
import { FilterType, OrderType, FilterScope } from '../../../shared/hooks';
import { styles } from './FilterBar.styles';

export interface FilterBarProps {
  filterType: FilterType;
  orderType: OrderType;
  filterScope: FilterScope;
  onFilterChange: (filter: FilterType) => void;
  onOrderChange: (order: OrderType) => void;
  onScopeChange: (scope: FilterScope) => void;
}

export function FilterBar({
  filterType,
  orderType,
  filterScope,
  onFilterChange,
  onOrderChange,
  onScopeChange,
}: FilterBarProps) {
  return (
    <View style={styles.container}>
      <View style={styles.filterSection}>
        <Text style={styles.sectionLabel}>Filter:</Text>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'all' && styles.filterButtonActive]}
          onPress={() => onFilterChange('all')}
        >
          <Text style={[styles.filterButtonText, filterType === 'all' && styles.filterButtonTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'retired' && styles.filterButtonActive]}
          onPress={() => onFilterChange('retired')}
        >
          <Text style={[styles.filterButtonText, filterType === 'retired' && styles.filterButtonTextActive]}>
            Retired
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'expired' && styles.filterButtonActive]}
          onPress={() => onFilterChange('expired')}
        >
          <Text style={[styles.filterButtonText, filterType === 'expired' && styles.filterButtonTextActive]}>
            Expired
          </Text>
        </TouchableOpacity>
      </View>

      {/* Scope section - only shown when filter is retired or expired */}
      {filterType !== 'all' && (
        <View style={styles.scopeSection}>
          <Text style={styles.sectionLabel}>Scope:</Text>
          <TouchableOpacity
            style={[styles.scopeButton, filterScope === 'current' && styles.scopeButtonActive]}
            onPress={() => onScopeChange('current')}
          >
            <Text style={[styles.scopeButtonText, filterScope === 'current' && styles.scopeButtonTextActive]}>
              In this space
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.scopeButton, filterScope === 'everywhere' && styles.scopeButtonActive]}
            onPress={() => onScopeChange('everywhere')}
          >
            <Text style={[styles.scopeButtonText, filterScope === 'everywhere' && styles.scopeButtonTextActive]}>
              Everywhere
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.orderSection}>
        <Text style={styles.sectionLabel}>Order:</Text>
        <TouchableOpacity
          style={[styles.orderButton, orderType === 'deletableDate' && styles.orderButtonActive]}
          onPress={() => onOrderChange(orderType === 'deletableDate' ? 'none' : 'deletableDate')}
        >
          <Text style={[styles.orderButtonText, orderType === 'deletableDate' && styles.orderButtonTextActive]}>
            {orderType === 'deletableDate' ? '📅 ✓' : '📅'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
