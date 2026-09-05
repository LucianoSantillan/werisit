import { createAndPersistItem, updateAndPersistItem } from '../itemsPersistenceService';
import { setUUIDGenerator } from '../../../entities/utils/uuid';
import { randomUUID } from 'crypto';

// Item.create() validates its generated id is a real UUID v4; expo-crypto is
// globally mocked to a constant sentinel (jest.setup.js), so use Node's real
// UUID generator here instead — it is unrelated to the ImageRef ids under
// test, which do go through the mocked expo-crypto.
setUUIDGenerator(() => randomUUID());

jest.mock('../../../entities/item/itemsStore', () => ({
  itemsStoreHelpers: {
    getItem: jest.fn(),
    addItem: jest.fn(),
    updateItem: jest.fn(),
  },
}));

// Real Item only — the entities barrel also re-exports the space aggregate,
// which pulls spacesStore -> image-operations -> expo-sharing (unmocked here).
// itemsPersistenceService imports from '../../entities' (the barrel) to match
// the exact specifier app/__tests__/item-form.test.tsx mocks, so this test
// mocks the same specifier down to just the real Item.
jest.mock('../../../entities', () => {
  const actual = jest.requireActual('../../../entities/item/Item');
  return { Item: actual.Item };
});

const { itemsStoreHelpers } = jest.requireMock('../../../entities/item/itemsStore');

describe('itemsPersistenceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAndPersistItem', () => {
    it('mints an ImageRef for each image and persists spaceId/createdAt/ISO deletableDate', async () => {
      const deletableDate = new Date('2026-01-01T00:00:00.000Z');

      const result = await createAndPersistItem({
        name: 'Drill',
        description: 'Cordless drill',
        images: ['file://photo.jpg'],
        tags: ['tools'],
        deletableDate,
        quantity: 2,
        spaceId: 'space-1',
      });

      expect(itemsStoreHelpers.addItem).toHaveBeenCalledTimes(1);
      const persisted = itemsStoreHelpers.addItem.mock.calls[0][0];

      expect(persisted.name).toBe('Drill');
      expect(persisted.description).toBe('Cordless drill');
      expect(persisted.tags).toEqual(['tools']);
      expect(persisted.quantity).toBe(2);
      expect(persisted.spaceId).toBe('space-1');
      expect(persisted.deletableDate).toBe(deletableDate.toISOString());
      expect(typeof persisted.createdAt).toBe('string');
      expect(persisted.images).toEqual([
        { id: 'mocked-uuid', localUri: 'file://photo.jpg', downloadUrl: null },
      ]);
      expect(result).toBe(persisted);
    });

    it('leaves spaceId undefined when not provided', async () => {
      await createAndPersistItem({
        name: 'Hammer',
        quantity: 1,
      });

      const persisted = itemsStoreHelpers.addItem.mock.calls[0][0];
      expect(persisted.spaceId).toBeUndefined();
    });

    it('propagates rejection from Item.create for invalid input', async () => {
      await expect(
        createAndPersistItem({
          name: '',
          quantity: 1,
        })
      ).rejects.toBeTruthy();

      expect(itemsStoreHelpers.addItem).not.toHaveBeenCalled();
    });

    it('propagates a store-write failure', async () => {
      itemsStoreHelpers.addItem.mockImplementation(() => {
        throw new Error('store write failed');
      });

      await expect(
        createAndPersistItem({
          name: 'Drill',
          quantity: 1,
        })
      ).rejects.toThrow('store write failed');
    });
  });

  describe('updateAndPersistItem', () => {
    it('reuses an existing ImageRef when the localUri matches', async () => {
      itemsStoreHelpers.getItem.mockReturnValue({
        id: 'item-1',
        name: 'Drill',
        quantity: 1,
        createdAt: '2025-01-01T00:00:00.000Z',
        images: [{ id: 'existing-id', localUri: 'file://photo.jpg', downloadUrl: 'https://example.com/photo.jpg' }],
      });

      await updateAndPersistItem('item-1', {
        name: 'Drill updated',
        images: ['file://photo.jpg'],
        quantity: 1,
        retired: false,
      });

      expect(itemsStoreHelpers.updateItem).toHaveBeenCalledWith('item-1', expect.objectContaining({
        images: [{ id: 'existing-id', localUri: 'file://photo.jpg', downloadUrl: 'https://example.com/photo.jpg' }],
      }));
    });

    it('mints a new ImageRef for a new URI', async () => {
      itemsStoreHelpers.getItem.mockReturnValue({
        id: 'item-1',
        name: 'Drill',
        quantity: 1,
        createdAt: '2025-01-01T00:00:00.000Z',
        images: [{ id: 'existing-id', localUri: 'file://old.jpg', downloadUrl: null }],
      });

      await updateAndPersistItem('item-1', {
        name: 'Drill updated',
        images: ['file://new.jpg'],
        quantity: 1,
        retired: false,
      });

      expect(itemsStoreHelpers.updateItem).toHaveBeenCalledWith('item-1', expect.objectContaining({
        images: [{ id: 'mocked-uuid', localUri: 'file://new.jpg', downloadUrl: null }],
      }));
    });

    it('works when getItem returns undefined, minting fresh ImageRefs', async () => {
      itemsStoreHelpers.getItem.mockReturnValue(undefined);

      await updateAndPersistItem('item-1', {
        name: 'Drill',
        images: ['file://photo.jpg'],
        quantity: 1,
        retired: false,
      });

      expect(itemsStoreHelpers.updateItem).toHaveBeenCalledWith('item-1', expect.objectContaining({
        images: [{ id: 'mocked-uuid', localUri: 'file://photo.jpg', downloadUrl: null }],
      }));
    });

    it('passes retired and quantity through to the store update', async () => {
      itemsStoreHelpers.getItem.mockReturnValue(undefined);

      await updateAndPersistItem('item-1', {
        name: 'Drill',
        quantity: 5,
        retired: true,
      });

      expect(itemsStoreHelpers.updateItem).toHaveBeenCalledWith('item-1', expect.objectContaining({
        retired: true,
        quantity: 5,
      }));
    });

    it('propagates a store-write failure', async () => {
      itemsStoreHelpers.getItem.mockReturnValue(undefined);
      itemsStoreHelpers.updateItem.mockImplementation(() => {
        throw new Error('store update failed');
      });

      await expect(
        updateAndPersistItem('item-1', {
          name: 'Drill',
          quantity: 1,
          retired: false,
        })
      ).rejects.toThrow('store update failed');
    });
  });
});
