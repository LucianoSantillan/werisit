import { getLocationHierarchy } from '../location-helpers';
import { StoredItem } from '../../../features/items/itemsStore';
import { spacesStoreHelpers } from '../../../features/spaces/spacesStore';

// Mock the spacesStoreHelpers
jest.mock('../../../features/spaces/spacesStore', () => ({
  spacesStoreHelpers: {
    getSpace: jest.fn(),
  },
}));

describe('getLocationHierarchy', () => {
  const mockGetSpace = spacesStoreHelpers.getSpace as jest.MockedFunction<typeof spacesStoreHelpers.getSpace>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return empty array when item has no spaceId', () => {
    // Arrange
    const item: StoredItem = {
      id: 'item-1',
      name: 'Test Item',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 1,
    };

    // Act
    const result = getLocationHierarchy(item);

    // Assert
    expect(result).toEqual([]);
    expect(mockGetSpace).not.toHaveBeenCalled();
  });

  it('should return single level hierarchy for item in root space', () => {
    // Arrange
    const item: StoredItem = {
      id: 'item-1',
      name: 'Test Item',
      spaceId: 'space-1',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 1,
    };

    const rootSpace = {
      id: 'space-1',
      visibleId: '1',
      name: 'Root Space',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: undefined,
    };

    mockGetSpace.mockReturnValue(rootSpace);

    // Act
    const result = getLocationHierarchy(item);

    // Assert
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      space: rootSpace,
      isFinal: true,
    });
    expect(mockGetSpace).toHaveBeenCalledWith('space-1');
  });

  it('should return complete hierarchy path from root to final location for nested spaces', () => {
    // Arrange
    const item: StoredItem = {
      id: 'item-1',
      name: 'Test Item',
      spaceId: 'space-3',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 1,
    };

    const rootSpace = {
      id: 'space-1',
      visibleId: '1',
      name: 'House',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: undefined,
    };

    const middleSpace = {
      id: 'space-2',
      visibleId: '2',
      name: 'Garage',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: 'space-1',
    };

    const finalSpace = {
      id: 'space-3',
      visibleId: '3',
      name: 'Shelf',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: 'space-2',
    };

    mockGetSpace
      .mockReturnValueOnce(finalSpace)
      .mockReturnValueOnce(middleSpace)
      .mockReturnValueOnce(rootSpace);

    // Act
    const result = getLocationHierarchy(item);

    // Assert
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ space: rootSpace, isFinal: false });
    expect(result[1]).toEqual({ space: middleSpace, isFinal: false });
    expect(result[2]).toEqual({ space: finalSpace, isFinal: true });
    expect(mockGetSpace).toHaveBeenCalledTimes(3);
  });

  it('should stop building hierarchy when encountering deleted space', () => {
    // Arrange
    const item: StoredItem = {
      id: 'item-1',
      name: 'Test Item',
      spaceId: 'space-2',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 1,
    };

    const deletedSpace = {
      id: 'space-2',
      visibleId: '2',
      name: 'Deleted Space',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: 'space-1',
      deletedAt: '2025-01-16T00:00:00.000Z',
    };

    mockGetSpace.mockReturnValueOnce(deletedSpace);

    // Act
    const result = getLocationHierarchy(item);

    // Assert
    expect(result).toHaveLength(0);
    expect(mockGetSpace).toHaveBeenCalledWith('space-2');
    expect(mockGetSpace).toHaveBeenCalledTimes(1);
  });

  it('should handle circular parent references without infinite loop', () => {
    // Arrange
    const item: StoredItem = {
      id: 'item-1',
      name: 'Test Item',
      spaceId: 'space-1',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 1,
    };

    const space1 = {
      id: 'space-1',
      visibleId: '1',
      name: 'Space 1',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: 'space-2',
    };

    const space2 = {
      id: 'space-2',
      visibleId: '2',
      name: 'Space 2',
      createdAt: '2025-01-15T00:00:00.000Z',
      parentSpaceId: 'space-1',
    };

    mockGetSpace
      .mockReturnValueOnce(space1)
      .mockReturnValueOnce(space2);

    // Act
    const result = getLocationHierarchy(item);

    // Assert
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ space: space2, isFinal: false });
    expect(result[1]).toEqual({ space: space1, isFinal: true });
    expect(mockGetSpace).toHaveBeenCalledTimes(2);
  });
});
