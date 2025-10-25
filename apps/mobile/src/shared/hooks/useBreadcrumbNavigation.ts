import { useState } from 'react';
import type { StoredSpace } from '../../features/spaces/spacesStore';

interface Breadcrumb {
  id: string | null;
  name: string;
}

interface UseBreadcrumbNavigationParams {
  spaces: Record<string, StoredSpace>;
  isSearching: boolean;
  onSearchClear?: () => void;
}

export const useBreadcrumbNavigation = ({
  spaces,
  isSearching,
  onSearchClear,
}: UseBreadcrumbNavigationParams) => {
  const [currentSpaceId, setCurrentSpaceId] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([
    { id: null, name: 'Home' }
  ]);

  const buildBreadcrumbPath = (spaceId: string): Breadcrumb[] => {
    const currentSpace = spaces[spaceId];
    if (!currentSpace) return [];

    if (!currentSpace.parentSpaceId) {
      // This is a root space
      return [{ id: currentSpace.id, name: currentSpace.name }];
    }

    // Recursively build path from parent
    const parentPath = buildBreadcrumbPath(currentSpace.parentSpaceId);
    return [...parentPath, { id: currentSpace.id, name: currentSpace.name }];
  };

  const navigateToSpace = (space: StoredSpace) => {
    // If searching, build the full breadcrumb path from root to this space
    if (isSearching) {
      const path = buildBreadcrumbPath(space.id);
      setBreadcrumbs([{ id: null, name: 'Home' }, ...path]);
      setCurrentSpaceId(space.id);
      onSearchClear?.(); // Clear search when navigating
    } else {
      // Normal navigation - just add to current breadcrumbs
      setCurrentSpaceId(space.id);
      setBreadcrumbs([...breadcrumbs, { id: space.id, name: space.name }]);
    }
  };

  const navigateToBreadcrumb = (index: number) => {
    const crumb = breadcrumbs[index];
    setCurrentSpaceId(crumb.id);
    setBreadcrumbs(breadcrumbs.slice(0, index + 1));
  };

  const resetToHome = () => {
    setCurrentSpaceId(null);
    setBreadcrumbs([{ id: null, name: 'Home' }]);
  };

  return {
    currentSpaceId,
    breadcrumbs,
    navigateToSpace,
    navigateToBreadcrumb,
    resetToHome,
  };
};
