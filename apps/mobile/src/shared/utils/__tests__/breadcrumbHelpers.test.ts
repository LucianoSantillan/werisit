/**
 * Unit Tests: breadcrumbHelpers
 *
 * Tests the hierarchical path building functionality for spaces and items.
 * This feature allows users to see the complete location path (up to 3 levels)
 * for both spaces and items during navigation and browsing.
 */

import { getItemSpaceBreadcrumb, getSpaceParentPath } from '../breadcrumbHelpers';
import type { StoredSpace } from '../../../features/spaces/spacesStore';

describe('breadcrumbHelpers', () => {
  describe('getItemSpaceBreadcrumb', () => {
    it('should return "Home" when spaceId is undefined', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {};

      // Act
      const result = getItemSpaceBreadcrumb(undefined, spaces);

      // Assert
      expect(result).toBe('Home');
    });

    it('should return "Home" when spaceId does not exist in spaces', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'space-1': {
          id: 'space-1',
          visibleId: '1',
          name: 'Kitchen',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
      };

      // Act
      const result = getItemSpaceBreadcrumb('non-existent-id', spaces);

      // Assert
      expect(result).toBe('Home');
    });

    it('should return formatted breadcrumb for single root-level space', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'space-1': {
          id: 'space-1',
          visibleId: '42',
          name: 'Kitchen',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
      };

      // Act
      const result = getItemSpaceBreadcrumb('space-1', spaces);

      // Assert
      expect(result).toBe('Kitchen (ID: 42)');
    });

    it('should return formatted breadcrumb for nested spaces (2 levels)', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'parent-space': {
          id: 'parent-space',
          visibleId: '10',
          name: 'Garage',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
        'child-space': {
          id: 'child-space',
          visibleId: '15',
          name: 'Tool Cabinet',
          parentSpaceId: 'parent-space',
          createdAt: '2025-01-02T00:00:00.000Z',
        },
      };

      // Act
      const result = getItemSpaceBreadcrumb('child-space', spaces);

      // Assert
      expect(result).toBe('Garage → Tool Cabinet (ID: 15)');
    });

    it('should return formatted breadcrumb for deeply nested spaces (3+ levels)', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'grandparent-space': {
          id: 'grandparent-space',
          visibleId: '5',
          name: 'House',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
        'parent-space': {
          id: 'parent-space',
          visibleId: '10',
          name: 'Garage',
          parentSpaceId: 'grandparent-space',
          createdAt: '2025-01-02T00:00:00.000Z',
        },
        'child-space': {
          id: 'child-space',
          visibleId: '15',
          name: 'Tool Cabinet',
          parentSpaceId: 'parent-space',
          createdAt: '2025-01-03T00:00:00.000Z',
        },
        'grandchild-space': {
          id: 'grandchild-space',
          visibleId: '20',
          name: 'Top Drawer',
          parentSpaceId: 'child-space',
          createdAt: '2025-01-04T00:00:00.000Z',
        },
      };

      // Act
      const result = getItemSpaceBreadcrumb('grandchild-space', spaces);

      // Assert
      expect(result).toBe('House → Garage → Tool Cabinet → Top Drawer (ID: 20)');
    });
  });

  describe('getSpaceParentPath', () => {
    it('should return undefined for top-level space', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'top-level-space': {
          id: 'top-level-space',
          visibleId: '1',
          name: 'Living Room',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
      };

      // Act
      const result = getSpaceParentPath('top-level-space', spaces);

      // Assert
      expect(result).toBeUndefined();
    });

    it('should return undefined for non-existent spaceId', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'existing-space': {
          id: 'existing-space',
          visibleId: '5',
          name: 'Bedroom',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
      };

      // Act
      const result = getSpaceParentPath('non-existent-id', spaces);

      // Assert
      expect(result).toBeUndefined();
    });

    it('should return parent path for space with one parent', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'parent-space': {
          id: 'parent-space',
          visibleId: '10',
          name: 'Office',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
        'child-space': {
          id: 'child-space',
          visibleId: '20',
          name: 'Desk Drawer',
          parentSpaceId: 'parent-space',
          createdAt: '2025-01-02T00:00:00.000Z',
        },
      };

      // Act
      const result = getSpaceParentPath('child-space', spaces);

      // Assert
      expect(result).toBe('Office');
    });

    it('should return parent path for space with multiple ancestors', () => {
      // Arrange
      const spaces: Record<string, StoredSpace> = {
        'root-space': {
          id: 'root-space',
          visibleId: '1',
          name: 'Building',
          createdAt: '2025-01-01T00:00:00.000Z',
        },
        'parent-space': {
          id: 'parent-space',
          visibleId: '10',
          name: 'Floor 2',
          parentSpaceId: 'root-space',
          createdAt: '2025-01-02T00:00:00.000Z',
        },
        'grandparent-space': {
          id: 'grandparent-space',
          visibleId: '20',
          name: 'Storage Room',
          parentSpaceId: 'parent-space',
          createdAt: '2025-01-03T00:00:00.000Z',
        },
        'child-space': {
          id: 'child-space',
          visibleId: '30',
          name: 'Shelf A',
          parentSpaceId: 'grandparent-space',
          createdAt: '2025-01-04T00:00:00.000Z',
        },
      };

      // Act
      const result = getSpaceParentPath('child-space', spaces);

      // Assert
      expect(result).toBe('Building → Floor 2 → Storage Room');
    });

    it('should handle broken parent chain gracefully', () => {
      // Arrange - parent references non-existent space
      const spaces: Record<string, StoredSpace> = {
        'child-space': {
          id: 'child-space',
          visibleId: '30',
          name: 'Orphaned Shelf',
          parentSpaceId: 'non-existent-parent',
          createdAt: '2025-01-04T00:00:00.000Z',
        },
      };

      // Act
      const result = getSpaceParentPath('child-space', spaces);

      // Assert
      expect(result).toBeUndefined();
    });
  });
});
