import { View, TouchableOpacity, Text, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { colors } from '../../../shared/theme/colors';

interface SearchBarProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onResetToHome: () => void;
  onAISearch: () => void;
  isAISearching: boolean;
}

export function SearchBar({ searchQuery, onSearchQueryChange, onResetToHome, onAISearch, isAISearching }: SearchBarProps) {
  const { t } = useTranslation();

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
        placeholder={t('searchBar.placeholder')}
        placeholderTextColor={colors.textMuted}
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity
          style={styles.aiSearchButton}
          onPress={onAISearch}
          disabled={isAISearching}
        >
          {isAISearching ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.aiSearchText}>{t('searchBar.aiLabel')}</Text>
          )}
        </TouchableOpacity>
      )}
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
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: colors.surface,
  },
  aiSearchButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiSearchText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  clearSearchButton: {
    marginLeft: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearSearchText: {
    fontSize: 18,
    color: colors.textMuted,
  },
});
