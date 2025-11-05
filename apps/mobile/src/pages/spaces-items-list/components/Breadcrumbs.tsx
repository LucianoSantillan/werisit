import { View, TouchableOpacity, Text, ScrollView, StyleSheet } from 'react-native';

interface Breadcrumb {
  id: string | null;
  name: string;
}

interface BreadcrumbsProps {
  breadcrumbs: Breadcrumb[];
  onBreadcrumbClick: (index: number) => void;
}

export function Breadcrumbs({ breadcrumbs, onBreadcrumbClick }: BreadcrumbsProps) {
  return (
    <View style={styles.breadcrumbContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {breadcrumbs.map((crumb, index) => (
          <View key={`${crumb.id}-${index}`} style={styles.breadcrumbItem}>
            <TouchableOpacity onPress={() => onBreadcrumbClick(index)}>
              <Text style={[
                styles.breadcrumbText,
                index === breadcrumbs.length - 1 && styles.breadcrumbTextActive
              ]}>
                {crumb.name}
              </Text>
            </TouchableOpacity>
            {index < breadcrumbs.length - 1 && (
              <Text style={styles.breadcrumbSeparator}> / </Text>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  breadcrumbContainer: {
    padding: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  breadcrumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbText: {
    fontSize: 16,
    color: '#666',
  },
  breadcrumbTextActive: {
    color: '#007AFF',
    fontWeight: '600',
  },
  breadcrumbSeparator: {
    fontSize: 16,
    color: '#999',
  },
});
