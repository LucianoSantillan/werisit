import { renderHook } from '@testing-library/react-native';
import { readTierUsage, useTierLimits } from '../useTierLimits';
import type { StoredItem } from '../../../entities/item/itemsStore';
import type { StoredSpace } from '../../../entities/space/spacesStore';

jest.mock('../../../entities/item/itemsStore', () => ({
  itemsStore$: {
    items: {
      get: jest.fn(() => ({})),
    },
  },
}));

jest.mock('../../../entities/space/spacesStore', () => ({
  spacesStore$: {
    spaces: {
      get: jest.fn(() => ({})),
    },
  },
}));

jest.mock('../SubscriptionContext', () => ({
  useSubscription: jest.fn(),
}));

import { itemsStore$ } from '../../../entities/item/itemsStore';
import { spacesStore$ } from '../../../entities/space/spacesStore';
import { useSubscription } from '../SubscriptionContext';

const items: Record<string, StoredItem> = {
  'item-1': { id: 'item-1', name: 'Item 1', createdAt: '2025-01-15T00:00:00.000Z', quantity: 1 },
  'item-2': { id: 'item-2', name: 'Item 2', createdAt: '2025-01-15T00:00:00.000Z', quantity: 1 },
  'item-3-deleted': {
    id: 'item-3-deleted',
    name: 'Deleted Item',
    createdAt: '2025-01-15T00:00:00.000Z',
    quantity: 1,
    deletedAt: '2025-02-01T00:00:00.000Z',
  },
};

const spaces: Record<string, StoredSpace> = {
  'space-1': { id: 'space-1', visibleId: '1', name: 'Space 1', createdAt: '2025-01-15T00:00:00.000Z' },
  'space-2-deleted': {
    id: 'space-2-deleted',
    visibleId: '2',
    name: 'Deleted Space',
    createdAt: '2025-01-15T00:00:00.000Z',
    deletedAt: '2025-02-01T00:00:00.000Z',
  },
};

describe('readTierUsage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (itemsStore$.items.get as jest.Mock).mockReturnValue(items);
    (spacesStore$.spaces.get as jest.Mock).mockReturnValue(spaces);
  });

  it('excludes deletedAt rows from BOTH item and space counts', () => {
    const usage = readTierUsage(false);

    // 2 active items (item-3-deleted excluded), 1 active space (space-2-deleted excluded)
    expect(usage.items.count).toBe(2);
    expect(usage.spaces.count).toBe(1);
  });

  it('returns zero counts when both stores are empty', () => {
    (itemsStore$.items.get as jest.Mock).mockReturnValue({});
    (spacesStore$.spaces.get as jest.Mock).mockReturnValue({});

    const usage = readTierUsage(false);

    expect(usage.items.count).toBe(0);
    expect(usage.spaces.count).toBe(0);
  });

  it('uses the free limit when not entitled', () => {
    const usage = readTierUsage(false);

    expect(usage.items.limit).toBe(30);
    expect(usage.spaces.limit).toBe(15);
  });

  it('uses the paid limit when entitled', () => {
    const usage = readTierUsage(true);

    expect(usage.items.limit).toBe(300);
    expect(usage.spaces.limit).toBe(50);
  });

  it('recomputes the count and flips canCreate back to true once a row gains deletedAt', () => {
    // At the free item limit (30): canCreate is false.
    const atLimitItems: Record<string, StoredItem> = {};
    for (let i = 0; i < 30; i++) {
      atLimitItems[`item-${i}`] = {
        id: `item-${i}`,
        name: `Item ${i}`,
        createdAt: '2025-01-15T00:00:00.000Z',
        quantity: 1,
      };
    }
    (itemsStore$.items.get as jest.Mock).mockReturnValue(atLimitItems);

    const usageBeforeDelete = readTierUsage(false);
    expect(usageBeforeDelete.items.count).toBe(30);
    expect(usageBeforeDelete.items.canCreate).toBe(false);

    // Deleting one row is never itself blocked; a subsequent read must reflect it.
    const afterDelete = {
      ...atLimitItems,
      'item-0': { ...atLimitItems['item-0'], deletedAt: '2025-03-01T00:00:00.000Z' },
    };
    (itemsStore$.items.get as jest.Mock).mockReturnValue(afterDelete);

    const usageAfterDelete = readTierUsage(false);
    expect(usageAfterDelete.items.count).toBe(29);
    expect(usageAfterDelete.items.canCreate).toBe(true);
  });
});

describe('useTierLimits', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (itemsStore$.items.get as jest.Mock).mockReturnValue(items);
    (spacesStore$.spaces.get as jest.Mock).mockReturnValue(spaces);
  });

  it('derives usage from the subscription context and the stores', () => {
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: false });

    const { result } = renderHook(() => useTierLimits());

    expect(result.current.items.count).toBe(2);
    expect(result.current.items.limit).toBe(30);
    expect(result.current.items.canCreate).toBe(true);
    expect(result.current.spaces.count).toBe(1);
    expect(result.current.spaces.limit).toBe(15);
  });

  it('flips to the paid limit when the user is entitled', () => {
    (useSubscription as jest.Mock).mockReturnValue({ isEntitled: true });

    const { result } = renderHook(() => useTierLimits());

    expect(result.current.items.limit).toBe(300);
    expect(result.current.spaces.limit).toBe(50);
  });
});
