import { useState, forwardRef, useEffect, useImperativeHandle, useRef, useMemo } from 'react';
import { observer } from '@legendapp/state/react';
import type { BreadcrumbNavigationRef } from '../../../features/spaces/useBreadcrumbNavigation';
import type { FilterType, FilterScope } from '../../../features/spaces-items-list/useItemFiltersAndOrdering';
import { Breadcrumbs, type BreadcrumbsRef } from './Breadcrumbs';
import { SearchBar } from './SearchBar';

/**
 * Custom hook to manage search query state and derived searching status
 */
function useSearchQuery() {
  const [searchQuery, setSearchQuery] = useState('');

  const isSearching = useMemo(
    () => searchQuery.trim().length > 0,
    [searchQuery]
  );

  return {
    searchQuery,
    setSearchQuery,
    isSearching,
  };
}

interface NavigationSectionProps {
  /**
   * Callback invoked when the current space changes
   * @param spaceId - The ID of the space being navigated to, or null for root/home
   */
  onSpaceChange: (spaceId: string | null) => void;
  /**
   * Callback invoked when the search query changes
   * @param query - The current search query text
   */
  onSearchQueryChange: (query: string) => void;
  /**
   * Whether to show the search bar (hidden when filters are active)
   */
  showSearch?: boolean;
  /**
   * The current filter type (all, retired, expired)
   */
  filterType: FilterType;
  /**
   * The current filter scope (current, everywhere)
   */
  filterScope: FilterScope;
  /**
   * Callback invoked when user taps the AI search button
   */
  onAISearch: () => void;
  /**
   * Whether an AI search is currently in progress
   */
  isAISearching: boolean;
}

export type NavigationSectionRef = BreadcrumbNavigationRef;

const NavigationSectionComponent = forwardRef<NavigationSectionRef, NavigationSectionProps>(
  function NavigationSection({ onSpaceChange, onSearchQueryChange, showSearch = true, filterType, filterScope, onAISearch, isAISearching }, ref) {
  // Manage current space ID state
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);

  // Use search query hook to manage search state
  const { searchQuery, setSearchQuery, isSearching } = useSearchQuery();

  // Ref to Breadcrumbs component
  const breadcrumbsRef = useRef<BreadcrumbsRef>(null);

  // Sync internal state changes to parent component
  useEffect(() => {
    onSpaceChange(currentSpaceId);
  }, [currentSpaceId, onSpaceChange]);

  useEffect(() => {
    onSearchQueryChange(searchQuery);
  }, [searchQuery, onSearchQueryChange]);

  // Expose navigation methods to parent via ref
  useImperativeHandle(ref, () => ({
    navigateToSpace: (space) => {
      if (breadcrumbsRef.current) {
        breadcrumbsRef.current.navigateToSpace(space);
        return;
      }
      // Breadcrumbs are unmounted while searching, so there is no ref to delegate to.
      // Clear the search and set the space; Breadcrumbs remounts and rebuilds the path
      // from currentSpaceId.
      setSearchQuery('');
      setCurrentSpaceId(space.id);
    },
  }));

  // Determine if breadcrumbs should be hidden
  const shouldHideBreadcrumbs = isSearching || (filterType !== 'all' && filterScope === 'everywhere');

  return (
    <>
      {/* Breadcrumb Navigation - hidden when searching or in everywhere filter mode */}
      {!shouldHideBreadcrumbs && (
        <Breadcrumbs
          ref={breadcrumbsRef}
          isSearching={isSearching}
          onSearchClear={() => {}}
          onSpaceIdChange={setCurrentSpaceId}
          currentSpaceId={currentSpaceId}
        />
      )}

      {/* Search input - conditionally shown */}
      {showSearch && (
        <SearchBar
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onResetToHome={() => {
    setCurrentSpaceId(null);
    breadcrumbsRef.current?.resetBreadcrumbs();
  }}
          onAISearch={onAISearch}
          isAISearching={isAISearching}
        />
      )}
    </>
  );
});

export const NavigationSection = observer(NavigationSectionComponent);
