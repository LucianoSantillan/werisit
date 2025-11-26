import { View, TouchableOpacity, Text, TextInput, StyleSheet } from 'react-native';

interface SearchBarProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onResetToHome: () => void;
}

export function SearchBar({ searchQuery, onSearchQueryChange, onResetToHome }: SearchBarProps) {
  // Handle clear search
  const handleClearSearch = () => {
    onSearchQueryChange('');
    onResetToHome();
  };

  return (
    <View style={styles.searchContainer}>
      <TextInput
        testID="search-input"
        style={styles.searchInput}
        value={searchQuery}
        onChangeText={onSearchQueryChange}
        placeholder="Search..."
        placeholderTextColor="#999"
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity
          style={styles.clearSearchButton}
          onPress={handleClearSearch}
        >
          <Text style={styles.clearSearchText}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  clearSearchButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearSearchText: {
    fontSize: 18,
    color: '#666',
  },
});
