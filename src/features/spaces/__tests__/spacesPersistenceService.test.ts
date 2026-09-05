import { createAndPersistSpace, updateAndPersistSpace } from '../spacesPersistenceService';
import { setUUIDGenerator } from '../../../entities/utils/uuid';
import { randomUUID } from 'crypto';

// Space.create() validates its generated id is a real UUID v4; expo-crypto is
// globally mocked to a constant sentinel (jest.setup.js), so use Node's real
// UUID generator here instead — it is unrelated to the ImageRef ids under
// test, which do go through the mocked expo-crypto.
setUUIDGenerator(() => randomUUID());

jest.mock('../../../entities/space/spacesStore', () => ({
  spacesStoreHelpers: {
    generateNextVisibleId: jest.fn(() => 'visible-1'),
    addSpace: jest.fn(),
    updateSpace: jest.fn(),
  },
}));

// Real Space only — the entities barrel also re-exports the item aggregate,
// which pulls itemsStore -> firebase-image-storage -> firebase.ts (unmocked
// here). spacesPersistenceService imports from '../../entities' (the barrel),
// so this test mocks the same specifier down to just the real Space.
jest.mock('../../../entities', () => {
  const actual = jest.requireActual('../../../entities/space/Space');
  return { Space: actual.Space };
});

jest.mock('../../../shared/lib/file-logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), log: jest.fn(), debug: jest.fn() },
}));

const { spacesStoreHelpers } = jest.requireMock('../../../entities/space/spacesStore');

describe('spacesPersistenceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    spacesStoreHelpers.generateNextVisibleId.mockReturnValue('visible-1');
  });

  describe('createAndPersistSpace', () => {
    it('assigns ImageRefs and a generated visibleId when both images are given', async () => {
      const result = await createAndPersistSpace({
        name: 'Garage',
        image: 'file://image.jpg',
        statusImage: 'file://status.jpg',
      });

      expect(spacesStoreHelpers.addSpace).toHaveBeenCalledTimes(1);
      const persisted = spacesStoreHelpers.addSpace.mock.calls[0][0];

      expect(persisted.name).toBe('Garage');
      expect(persisted.visibleId).toBe('visible-1');
      expect(persisted.image).toEqual({ id: 'mocked-uuid', localUri: 'file://image.jpg', downloadUrl: null });
      expect(persisted.statusImage).toEqual({ id: 'mocked-uuid', localUri: 'file://status.jpg', downloadUrl: null });
      expect(typeof persisted.createdAt).toBe('string');
      expect(result).toBe(persisted);
    });

    it('leaves image and statusImage undefined when neither is provided', async () => {
      await createAndPersistSpace({ name: 'Attic' });

      const persisted = spacesStoreHelpers.addSpace.mock.calls[0][0];
      expect(persisted.image).toBeUndefined();
      expect(persisted.statusImage).toBeUndefined();
    });

    it('propagates rejection from Space.create for invalid input', async () => {
      await expect(createAndPersistSpace({ name: '' })).rejects.toBeTruthy();

      expect(spacesStoreHelpers.addSpace).not.toHaveBeenCalled();
    });

    it('propagates a store-write failure', async () => {
      spacesStoreHelpers.addSpace.mockImplementation(() => {
        throw new Error('store write failed');
      });

      await expect(createAndPersistSpace({ name: 'Garage' })).rejects.toThrow('store write failed');
    });
  });

  describe('updateAndPersistSpace', () => {
    it('updates only name and converted images, without regenerating the visibleId', async () => {
      await updateAndPersistSpace('space-1', {
        name: 'Garage renamed',
        image: 'file://new-image.jpg',
      });

      expect(spacesStoreHelpers.updateSpace).toHaveBeenCalledWith('space-1', {
        name: 'Garage renamed',
        image: { id: 'mocked-uuid', localUri: 'file://new-image.jpg', downloadUrl: null },
        statusImage: undefined,
      });
      expect(spacesStoreHelpers.generateNextVisibleId).not.toHaveBeenCalled();
    });

    it('propagates a store-write failure', async () => {
      spacesStoreHelpers.updateSpace.mockImplementation(() => {
        throw new Error('store update failed');
      });

      await expect(
        updateAndPersistSpace('space-1', { name: 'Garage' })
      ).rejects.toThrow('store update failed');
    });
  });
});
