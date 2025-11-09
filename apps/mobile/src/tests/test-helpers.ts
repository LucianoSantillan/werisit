import { StoredItem } from '../features/items/itemsStore';
import { StoredSpace } from '../features/spaces/spacesStore';

/**
 * Helper function to create a mock item for testing
 */
export const createMockItem = (overrides?: Partial<StoredItem>): StoredItem => ({
  id: `item-${Math.random().toString(36).substr(2, 9)}`,
  name: 'Test Item',
  description: 'Test description',
  images: [],
  tags: [],
  quantity: 1,
  createdAt: new Date().toISOString(),
  ...overrides,
});

/**
 * Helper function to create a mock space for testing
 */
export const createMockSpace = (overrides?: Partial<StoredSpace>): StoredSpace => ({
  id: `space-${Math.random().toString(36).substr(2, 9)}`,
  visibleId: '1',
  name: 'Test Space',
  createdAt: new Date().toISOString(),
  ...overrides,
});

/**
 * Helper to create multiple mock items
 */
export const createMockItems = (count: number, overrides?: Partial<StoredItem>): StoredItem[] => {
  return Array.from({ length: count }, (_, i) =>
    createMockItem({ name: `Test Item ${i + 1}`, ...overrides })
  );
};

/**
 * Helper to create multiple mock spaces
 */
export const createMockSpaces = (count: number, overrides?: Partial<StoredSpace>): StoredSpace[] => {
  return Array.from({ length: count }, (_, i) =>
    createMockSpace({ name: `Test Space ${i + 1}`, visibleId: `${i + 1}`, ...overrides })
  );
};

/**
 * Helper to wait for async state updates
 */
export const waitForStateUpdate = () => new Promise(resolve => setTimeout(resolve, 0));
