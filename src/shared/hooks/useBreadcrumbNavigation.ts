import { useState, useImperativeHandle, useEffect } from 'react';
import type { Ref } from 'react';
import { BackHandler } from 'react-native';
import { spacesStore$, type StoredSpace } from '../../features/spaces/spacesStore';

interface Breadcrumb {
  id: string | null;
  name: string;
}

export interface BreadcrumbNavigationRef {
  navigateToSpace: (space: StoredSpace) => void;
}

interface UseBreadcrumbNavigationParams {
  isSearching: boolean;
  onSearchClear?: () => void;
  onSpaceIdChange: (spaceId: string | null) => void;
  currentSpaceId: string | null;
  ref?: Ref<BreadcrumbNavigationRef>;
}

export const useBreadcrumbNavigation = ({
  isSearching,
  onSearchClear,
  onSpaceIdChange,
  currentSpaceId,
  ref,
}: UseBreadcrumbNavigationParams) => {
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([
    { id: null, name: 'Home' }
  ]);
  const spaces = spacesStore$.spaces.get();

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
      onSpaceIdChange(space.id);
      onSearchClear?.(); // Clear search when navigating
    } else {
      // Normal navigation - just add to current breadcrumbs
      onSpaceIdChange(space.id);
      setBreadcrumbs([...breadcrumbs, { id: space.id, name: space.name }]);
    }
  };

  const navigateToBreadcrumb = (index: number) => {
    const crumb = breadcrumbs[index];
    onSpaceIdChange(crumb.id);
    setBreadcrumbs(breadcrumbs.slice(0, index + 1));
  };

  const resetBreadcrumbs = () => {
    setBreadcrumbs([{ id: null, name: 'Home' }]);
  };

  // Restore breadcrumb path when component mounts with a non-null currentSpaceId
  // This fixes the issue where breadcrumbs are lost when switching filter scopes
  useEffect(() => {
    if (currentSpaceId && breadcrumbs.length === 1 && breadcrumbs[0].id === null) {
      // Only restore if we're at Home and currentSpaceId is set
      const path = buildBreadcrumbPath(currentSpaceId);
      if (path.length > 0) {
        setBreadcrumbs([{ id: null, name: 'Home' }, ...path]);
      }
    }
  }, [currentSpaceId]);

  // Pop one breadcrumb level on Android hardware/gesture back instead of
  // falling through to the default nav (which would exit the app, since
  // entering a space never pushes a real navigation-stack screen)
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (breadcrumbs.length > 1) {
        navigateToBreadcrumb(breadcrumbs.length - 2);
        return true;
      }
      return false;
    });

    return () => subscription.remove();
  }, [breadcrumbs]);

  // Expose navigation methods via ref
  useImperativeHandle(ref, () => ({
    navigateToSpace,
  }));

  return {
    breadcrumbs,
    navigateToSpace,
    navigateToBreadcrumb,
    resetBreadcrumbs,
  };
};
