import { renderHook } from '@testing-library/react-native';
import { useTotalQuantity } from '../useTotalQuantity';
import type { StoredItem } from '../../../features/items/itemsStore';
import type { StoredSpace } from '../../../features/spaces/spacesStore';

// Mock the itemsStore
jest.mock('../../../features/items/itemsStore', () => ({
  itemsStore$: {
    items: {
      get: jest.fn(() => ({})),
    },
  },
}));

// Mock the spacesStore
jest.mock('../../../features/spaces/spacesStore', () => ({
  spacesStore$: {
    spaces: {
      get: jest.fn(() => ({})),
    },
  },
}));

describe('useTotalQuantity', () => {
  const items: Record<string, StoredItem> = {
    'item-1': {
      id: 'item-1',
      name: 'Item 1',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 3,
      spaceId: 'space-1',
    },
    'item-2': {
      id: 'item-2',
      name: 'Item 2',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 5,
      spaceId: 'space-2',
    },
    'item-3-deleted': {
      id: 'item-3-deleted',
      name: 'Deleted Item',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 100,
      spaceId: 'space-1',
      deletedAt: '2025-02-01T00:00:00.000Z',
    },
    'item-4-retired': {
      id: 'item-4-retired',
      name: 'Retired Item',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 50,
      spaceId: 'space-1',
      retired: true,
    },
    'item-5-no-quantity': {
      id: 'item-5-no-quantity',
      name: 'No Quantity Item',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: undefined as unknown as number,
      spaceId: 'space-1',
    },
    'item-6-no-space': {
      id: 'item-6-no-space',
      name: 'No Space Item',
      createdAt: '2025-01-15T00:00:00.000Z',
      quantity: 2,
    },
  };

  const spaces: Record<string, StoredSpace> = {
    'space-1': {
      id: 'space-1',
      visibleId: '1',
      name: 'Space 1',
      createdAt: '2025-01-15T00:00:00.000Z',
    },
    'space-2': {
      id: 'space-2',
      visibleId: '2',
      name: 'Space 2 (descendant of space-1)',
      parentSpaceId: 'space-1',
      createdAt: '2025-01-15T00:00:00.000Z',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    const { itemsStore$ } = require('../../../features/items/itemsStore');
    const { spacesStore$ } = require('../../../features/spaces/spacesStore');
    itemsStore$.items.get.mockReturnValue(items);
    spacesStore$.spaces.get.mockReturnValue(spaces);
  });

  it('sums quantities across the given space and its descendants', () => {
    const { result } = renderHook(() => useTotalQuantity('space-1'));

    // item-1 (3) + item-5 (0, missing quantity) in space-1 + item-2 (5) in descendant space-2
    expect(result.current).toBe(8);
  });

  it('excludes deleted and retired items', () => {
    const { result } = renderHook(() => useTotalQuantity('space-1'));

    // item-3-deleted (100) and item-4-retired (50) must not be counted
    expect(result.current).toBe(8);
  });

  it('sums all non-deleted, non-retired items when spaceId is null', () => {
    const { result } = renderHook(() => useTotalQuantity(null));

    // item-1 (3) + item-2 (5) + item-5 (0) + item-6-no-space (2) = 10
    expect(result.current).toBe(10);
  });

  it('treats missing quantity as 0', () => {
    const onlyMissingQuantityItems: Record<string, StoredItem> = {
      'item-5-no-quantity': items['item-5-no-quantity'],
    };
    const { itemsStore$ } = require('../../../features/items/itemsStore');
    itemsStore$.items.get.mockReturnValue(onlyMissingQuantityItems);

    const { result } = renderHook(() => useTotalQuantity('space-1'));

    expect(result.current).toBe(0);
  });
});
