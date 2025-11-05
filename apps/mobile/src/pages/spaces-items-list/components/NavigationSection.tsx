import { useState, useImperativeHandle, forwardRef } from 'react';
import { observer } from '@legendapp/state/react';
import { spacesStore$, StoredSpace } from '../../../features/spaces/spacesStore';
import { useBreadcrumbNavigation } from '../../../shared/hooks';
import { Breadcrumbs } from './Breadcrumbs';
import { SearchBar } from './SearchBar';

interface NavigationSectionProps {
  /**
   * Callback invoked when navigation state changes (space navigation, search, or breadcrumb click)
   * @param spaceId - The ID of the space being navigated to, or null for root/home
   * @param isSearching - Whether the user is currently searching (search query is active)
   * @param searchQuery - The current search query text
   */
  onNavigate: (spaceId: string | null, isSearching: boolean, searchQuery: string) => void;
  /**
   * Whether to show the search bar (hidden when filters are active)
   */
  showSearch?: boolean;
}

export interface NavigationSectionRef {
  navigateToSpace: (space: StoredSpace) => void;
}

const NavigationSectionComponent = forwardRef<NavigationSectionRef, NavigationSectionProps>(
  function NavigationSection({ onNavigate, showSearch = true }, ref) {
  // Component owns its state
  const [searchQuery, setSearchQuery] = useState('');

  // Get spaces from store reactively
  const spaces = spacesStore$.spaces.get();

  // Use breadcrumb navigation hook
  const { currentSpaceId, breadcrumbs, navigateToSpace, navigateToBreadcrumb, resetToHome } = useBreadcrumbNavigation({
    spaces,
    isSearching: searchQuery.trim().length > 0,
    onSearchClear: () => setSearchQuery(''),
  });

  const isSearching = searchQuery.trim().length > 0;

  // Expose navigation methods to parent via ref
  useImperativeHandle(ref, () => ({
    navigateToSpace: (space: StoredSpace) => {
      navigateToSpace(space);
      onNavigate(space.id, isSearching, searchQuery);
    },
  }));

  const handleBreadcrumbClick = (index: number) => {
    navigateToBreadcrumb(index);
    const targetCrumb = breadcrumbs[index];
    onNavigate(targetCrumb.id, isSearching, searchQuery);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    onNavigate(currentSpaceId, query.trim().length > 0, query);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    resetToHome();
    onNavigate(null, false, '');
  };

  return (
    <>
      {/* Breadcrumb Navigation - hidden when searching */}
      {!isSearching && (
        <Breadcrumbs
          breadcrumbs={breadcrumbs}
          onBreadcrumbClick={handleBreadcrumbClick}
        />
      )}

      {/* Search input - conditionally shown */}
      {showSearch && (
        <SearchBar
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          onClearSearch={handleClearSearch}
        />
      )}
    </>
  );
});

export const NavigationSection = observer(NavigationSectionComponent);
