import { render, screen } from '@testing-library/react-native';
import { SpacesItemsList } from '../SpacesItemsList';
import type { StoredSpace } from '../../../../entities/space/spacesStore';
import * as breadcrumbHelpers from '../../../../entities/space/breadcrumbHelpers';

// Mock expo-router
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

// Mock the spacesStore
jest.mock('../../../../entities/space/spacesStore', () => ({
  spacesStore$: {
    spaces: {
      get: jest.fn(() => ({})),
    },
  },
}));

// Mock the logger
jest.mock('../../../../shared/lib/file-logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock the Firebase boundary — itemsStore transitively imports it, and initFirebase()
// throws at import time without real env vars
jest.mock('../../../../shared/lib/firebase', () => ({
  db: {},
  auth: {},
  storage: {},
}));

// Mock SpaceCard
jest.mock('../../../../widgets/space-card', () => ({
  SpaceCard: ({ space, parentPath }: any) => {
    const { Text, View } = require('react-native');
    return (
      <View testID={`space-card-${space.id}`}>
        <Text>Space: {space.name}</Text>
        {parentPath !== undefined && <Text>ParentPath: {parentPath || 'empty'}</Text>}
      </View>
    );
  },
}));

// Mock ItemCard
jest.mock('../../../../widgets/item-card', () => ({
  ItemCard: ({ item, spaceBreadcrumb, parentPath }: any) => {
    const { Text, View } = require('react-native');
    return (
      <View testID={`item-card-${item.id}`}>
        <Text>Item: {item.name}</Text>
        {spaceBreadcrumb !== undefined && <Text>SpaceBreadcrumb: {spaceBreadcrumb}</Text>}
        {parentPath !== undefined && <Text>ParentPath: {parentPath}</Text>}
      </View>
    );
  },
}));

describe('SpacesItemsList', () => {
  const mockNavigationRef = { current: null };
  const mockFullScreenImageRef = { current: null };
  const mockSpaceActionsMenuRef = { current: null };
  const mockItemActionsMenuRef = { current: null };
  const mockOnToggleItemSelection = jest.fn();
  const mockOnStartSelection = jest.fn();

  const spaces: Record<string, StoredSpace> = {
    'top-level-space-1': {
      id: 'top-level-space-1',
      visibleId: '1',
      name: 'Kitchen',
      createdAt: '2025-01-15T00:00:00.000Z',
    },
    'parent-space': {
      id: 'parent-space',
      visibleId: '10',
      name: 'Garage',
      createdAt: '2025-01-15T00:00:00.000Z',
    },
    'nested-space': {
      id: 'nested-space',
      visibleId: '20',
      name: 'Tool Cabinet',
      parentSpaceId: 'parent-space',
      createdAt: '2025-01-15T00:00:00.000Z',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock the spacesStore to return our test spaces
    const { spacesStore$ } = require('../../../../entities/space/spacesStore');
    spacesStore$.spaces.get.mockReturnValue(spaces);
  });

  it('should render SpaceCard with undefined parentPath for top-level spaces', () => {
    // Arrange
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockReturnValue(undefined);

    const data = [
      { type: 'space' as const, data: spaces['top-level-space-1'] },
    ];

    // Act
    render(
      <SpacesItemsList
        data={data}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    // Assert
    expect(screen.getByText('Space: Kitchen')).toBeTruthy();
    expect(screen.queryByText(/ParentPath:/)).toBeNull();
    expect(getSpaceParentPathSpy).toHaveBeenCalledWith('top-level-space-1', spaces);

    getSpaceParentPathSpy.mockRestore();
  });

  it('should render SpaceCard with correct parentPath for nested spaces', () => {
    // Arrange
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockReturnValue('Garage');

    const data = [
      { type: 'space' as const, data: spaces['nested-space'] },
    ];

    // Act
    render(
      <SpacesItemsList
        data={data}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    // Assert
    expect(screen.getByText('Space: Tool Cabinet')).toBeTruthy();
    expect(screen.getByText('ParentPath: Garage')).toBeTruthy();
    expect(getSpaceParentPathSpy).toHaveBeenCalledWith('nested-space', spaces);

    getSpaceParentPathSpy.mockRestore();
  });

  it('should compute parentPath using getSpaceParentPath for each space item', () => {
    // Arrange
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockImplementation((spaceId) => {
      if (spaceId === 'top-level-space-1') return undefined;
      if (spaceId === 'nested-space') return 'Garage';
      return undefined;
    });

    const data = [
      { type: 'space' as const, data: spaces['top-level-space-1'] },
      { type: 'space' as const, data: spaces['nested-space'] },
    ];

    // Act
    render(
      <SpacesItemsList
        data={data}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    // Assert
    expect(getSpaceParentPathSpy).toHaveBeenCalledTimes(2);
    expect(getSpaceParentPathSpy).toHaveBeenCalledWith('top-level-space-1', spaces);
    expect(getSpaceParentPathSpy).toHaveBeenCalledWith('nested-space', spaces);

    getSpaceParentPathSpy.mockRestore();
  });

  it('should handle spaces with missing parent references gracefully', () => {
    // Arrange
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockReturnValue(undefined);

    const orphanedSpace: StoredSpace = {
      id: 'orphaned-space',
      visibleId: '99',
      name: 'Orphaned Space',
      parentSpaceId: 'non-existent-parent',
      createdAt: '2025-01-15T00:00:00.000Z',
    };

    const data = [
      { type: 'space' as const, data: orphanedSpace },
    ];

    // Act
    render(
      <SpacesItemsList
        data={data}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    // Assert
    expect(screen.getByText('Space: Orphaned Space')).toBeTruthy();
    expect(screen.queryByText(/ParentPath:/)).toBeNull();
    expect(getSpaceParentPathSpy).toHaveBeenCalledWith('orphaned-space', spaces);

    getSpaceParentPathSpy.mockRestore();
  });

  it('should not pass parentPath to ItemCard components', () => {
    // Arrange
    const mockItem = {
      id: 'item-1',
      name: 'Hammer',
      spaceId: 'nested-space',
      createdAt: '2025-01-15T00:00:00.000Z',
    };

    const data = [
      { type: 'item' as const, data: mockItem },
    ];

    // Act
    render(
      <SpacesItemsList
        data={data}
        searchQuery="hammer"
        filterType="all"
        filterScope="everywhere"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    // Assert
    const itemCard = screen.getByTestId('item-card-item-1');
    expect(itemCard).toBeTruthy();
    expect(screen.getByText('Item: Hammer')).toBeTruthy();
    expect(screen.getByText(/SpaceBreadcrumb:/)).toBeTruthy(); // Should have spaceBreadcrumb
    expect(screen.queryByText(/ParentPath:/)).toBeNull(); // Should NOT have parentPath
  });

  it('splits spaces and items into counted sections and lists recently added items below', () => {
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockReturnValue(undefined);

    const item = (id: string, name: string) => ({ id, name, createdAt: '2025-01-15T00:00:00.000Z' });
    const data = [
      { type: 'space' as const, data: spaces['top-level-space-1'] },
      { type: 'space' as const, data: spaces['parent-space'] },
      { type: 'item' as const, data: item('item-a', 'Hammer') },
    ];

    render(
      <SpacesItemsList
        data={data}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
        recentItems={[{ ...item('item-b', 'Screwdriver'), quantity: 1 }]}
      />
    );

    expect(screen.getByText('Spaces inside (2)')).toBeTruthy();
    expect(screen.getByText('Objects (1)')).toBeTruthy();
    expect(screen.getByText('Recently added')).toBeTruthy();
    expect(screen.getByText('Screwdriver')).toBeTruthy();

    getSpaceParentPathSpy.mockRestore();
  });

  it('renders every space and item card fully when the household is over its tier limit', () => {
    // Tier limits only ever gate create/edit (item-form.tsx, useSpaceForm.ts); this list
    // has no tier awareness at all, so it must never dim, hide, or truncate rows for
    // being over the free-tier item/space count — read access is unconditional.
    // Kept within FlatList's default initialNumToRender (10) so every row is actually
    // mounted in this jsdom render, rather than testing RN's own virtualization.
    const getSpaceParentPathSpy = jest.spyOn(breadcrumbHelpers, 'getSpaceParentPath');
    getSpaceParentPathSpy.mockReturnValue(undefined);

    const spaceData = Array.from({ length: 4 }, (_, index) => ({
      type: 'space' as const,
      data: {
        id: `over-limit-space-${index}`,
        visibleId: String(index),
        name: `Over Limit Space ${index}`,
        createdAt: '2025-01-15T00:00:00.000Z',
      } satisfies StoredSpace,
    }));

    const itemData = Array.from({ length: 4 }, (_, index) => ({
      type: 'item' as const,
      data: {
        id: `over-limit-item-${index}`,
        name: `Over Limit Item ${index}`,
        spaceId: 'over-limit-space-0',
        createdAt: '2025-01-15T00:00:00.000Z',
      },
    }));

    render(
      <SpacesItemsList
        data={[...spaceData, ...itemData]}
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    spaceData.forEach(({ data: space }) => {
      expect(screen.getByTestId(`space-card-${space.id}`)).toBeTruthy();
    });
    itemData.forEach(({ data: item }) => {
      expect(screen.getByTestId(`item-card-${item.id}`)).toBeTruthy();
    });

    getSpaceParentPathSpy.mockRestore();
  });

  it('should render entries in the grid layout without losing any card', () => {
    const data = [
      { type: 'space' as const, data: spaces['top-level-space-1'] },
      { type: 'item' as const, data: { id: 'i1', name: 'Hammer' } },
      { type: 'item' as const, data: { id: 'i2', name: 'Saw' } },
      { type: 'item' as const, data: { id: 'i3', name: 'Drill' } },
    ];

    render(
      <SpacesItemsList
        data={data}
        layout="grid"
        searchQuery=""
        filterType="all"
        filterScope="current"
        navigationRef={mockNavigationRef}
        fullScreenImageRef={mockFullScreenImageRef}
        spaceActionsMenuRef={mockSpaceActionsMenuRef}
        itemActionsMenuRef={mockItemActionsMenuRef}
        selectionMode={false}
        selectedItemIds={new Set()}
        onToggleItemSelection={mockOnToggleItemSelection}
        onStartSelection={mockOnStartSelection}
      />
    );

    expect(screen.getByText('Space: Kitchen')).toBeTruthy();
    expect(screen.getByText('Item: Hammer')).toBeTruthy();
    expect(screen.getByText('Item: Saw')).toBeTruthy();
    expect(screen.getByText('Item: Drill')).toBeTruthy();
  });
});
