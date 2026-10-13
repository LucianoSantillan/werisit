import { View, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
  const hasQuery = searchQuery.trim().length > 0;

  // Handle clear search
  const handleClearSearch = () => {
    onSearchQueryChange('');
    onResetToHome();
  };

  return (
    <View style={styles.searchContainer}>
      <View style={styles.searchField}>
        <MaterialCommunityIcons name="magnify" size={22} color={colors.textMuted} />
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
            style={styles.clearSearchButton}
            onPress={handleClearSearch}
            accessibilityRole="button"
            accessibilityLabel={t('searchBar.clearAccessibilityLabel')}
          >
            <MaterialCommunityIcons name="close" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          testID="ai-search-button"
          style={[styles.aiSearchButton, !hasQuery && styles.aiSearchButtonIdle]}
          onPress={onAISearch}
          disabled={!hasQuery || isAISearching}
          accessibilityRole="button"
          accessibilityLabel={t('searchBar.aiSearchAccessibilityLabel')}
        >
          {isAISearching ? (
            <ActivityIndicator size="small" color={colors.aiAccent} />
          ) : (
            <MaterialCommunityIcons name="creation" size={22} color={hasQuery ? colors.aiAccent : colors.textMuted} />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 52,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 4,
    fontSize: 16,
    color: colors.textPrimary,
  },
  aiSearchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.aiAccentSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aiSearchButtonIdle: {
    backgroundColor: 'transparent',
  },
  clearSearchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
