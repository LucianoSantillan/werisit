import { View, TouchableOpacity, Text } from 'react-native';
import { FilterType, OrderType } from '../../../shared/hooks';
import { styles } from './FilterBar.styles';

export interface FilterBarProps {
  filterType: FilterType;
  orderType: OrderType;
  onFilterChange: (filter: FilterType) => void;
  onOrderChange: (order: OrderType) => void;
}

export function FilterBar({
  filterType,
  orderType,
  onFilterChange,
  onOrderChange,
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
