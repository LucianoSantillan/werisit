jest.mock('../../../shared/lib/image-operations', () => ({
  deleteImageFile: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../shared/lib/file-logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../../../shared/lib/firebase-image-storage', () => ({
  imageStorage: {
    downloadImageToLocal: jest.fn(() => Promise.resolve('mocked-local-uri')),
    uploadImage: jest.fn(() => Promise.resolve('mocked-download-url')),
    deleteImage: jest.fn(() => Promise.resolve()),
  },
  localImageExists: jest.fn(),
  getImageStoragePath: jest.fn((householdId: string, imageId: string) => `households/${householdId}/images/${imageId}.jpg`),
}));

jest.mock('../../../shared/lib/firestore-sync', () => ({
  isRemoteUpdate: { value: false },
  firestoreSync: {
    pushDocument: jest.fn(() => Promise.resolve()),
    deleteDocument: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('../../utils/imageMigration', () => ({
  migrateSpaceImage: jest.fn((image) => image),
}));

import { spacesStore$, spacesStoreHelpers, setSpacesHouseholdId, applyRemoteSpaceChanges, StoredSpace } from '../spacesStore';
import { imageStorage, localImageExists } from '../../../shared/lib/firebase-image-storage';
import { isRemoteUpdate } from '../../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../../shared/lib/firestore-sync';

const mockLocalImageExists = localImageExists as jest.Mock;
const mockDeleteImage = imageStorage.deleteImage as jest.Mock;

function baseSpace(overrides: Partial<StoredSpace> = {}): StoredSpace {
  return {
    id: 'space-1',
    visibleId: '1',
    name: 'Test Space',
    createdAt: '2025-01-15T00:00:00.000Z',
    ...overrides,
  };
}

describe('applyRemoteSpaceChanges', () => {
  beforeEach(() => {
    spacesStore$.spaces.set({});
    jest.clearAllMocks();
  });

  it('sets a space as-is when there is no local counterpart', () => {
    const remoteSpace = baseSpace({ name: 'Remote Space' });
    const change: RemoteChange<StoredSpace> = { type: 'added', docId: 'space-1', data: remoteSpace };

    applyRemoteSpaceChanges([change]);

    expect(spacesStore$.spaces['space-1'].get()).toEqual(remoteSpace);
  });

  it('preserves the local image localUri when the same image already exists on device', () => {
    const localSpace = baseSpace({
      image: { id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: null },
    });
    spacesStore$.spaces['space-1'].set(localSpace);
    mockLocalImageExists.mockReturnValue(true);

    const remoteSpace = baseSpace({
      image: { id: 'img-1', localUri: '', downloadUrl: 'https://example.com/img-1.jpg' },
    });
    const change: RemoteChange<StoredSpace> = { type: 'modified', docId: 'space-1', data: remoteSpace };

    applyRemoteSpaceChanges([change]);

    expect(spacesStore$.spaces['space-1'].image.get()).toEqual({
      id: 'img-1',
      localUri: 'file://local/img-1.jpg',
      downloadUrl: 'https://example.com/img-1.jpg',
    });
  });

  it('takes the remote image as-is when the local image id does not match', () => {
    const localSpace = baseSpace({
      image: { id: 'img-old', localUri: 'file://local/img-old.jpg', downloadUrl: null },
    });
    spacesStore$.spaces['space-1'].set(localSpace);
    mockLocalImageExists.mockReturnValue(true);

    const remoteSpace = baseSpace({
      image: { id: 'img-new', localUri: '', downloadUrl: 'https://example.com/img-new.jpg' },
    });
    const change: RemoteChange<StoredSpace> = { type: 'modified', docId: 'space-1', data: remoteSpace };

    applyRemoteSpaceChanges([change]);

    expect(spacesStore$.spaces['space-1'].image.get()).toEqual({
      id: 'img-new',
      localUri: '',
      downloadUrl: 'https://example.com/img-new.jpg',
    });
  });

  it('deletes the space on a removed change', () => {
    spacesStore$.spaces['space-1'].set(baseSpace());
    const change: RemoteChange<StoredSpace> = { type: 'removed', docId: 'space-1', data: null };

    applyRemoteSpaceChanges([change]);

    expect(spacesStore$.spaces['space-1'].get()).toBeUndefined();
  });

  it('resets isRemoteUpdate to false even if applying a change throws', () => {
    const badChange = { type: 'modified', docId: 'space-1', data: null } as unknown as RemoteChange<StoredSpace>;

    expect(() => applyRemoteSpaceChanges([badChange])).toThrow();
    expect(isRemoteUpdate.value).toBe(false);
  });
});

describe('spacesStoreHelpers cloud image cleanup', () => {
  const spaceWithBothImages = () =>
    baseSpace({
      image: { id: 'img-thumb', localUri: 'file://local/thumb.jpg', downloadUrl: 'https://example.com/thumb.jpg' },
      statusImage: { id: 'img-status', localUri: 'file://local/status.jpg', downloadUrl: 'https://example.com/status.jpg' },
    });

  beforeEach(() => {
    spacesStore$.spaces.set({});
    jest.clearAllMocks();
    setSpacesHouseholdId('household-1');
  });

  afterEach(() => {
    setSpacesHouseholdId(null);
  });

  it('deletes both image and statusImage from Cloud Storage on soft delete', () => {
    spacesStore$.spaces['space-1'].set(spaceWithBothImages());

    spacesStoreHelpers.markAsDeleted('space-1');

    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-thumb.jpg');
    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-status.jpg');
    expect(mockDeleteImage).toHaveBeenCalledTimes(2);
  });

  it('deletes both image and statusImage from Cloud Storage on hard delete', () => {
    spacesStore$.spaces['space-1'].set(spaceWithBothImages());

    spacesStoreHelpers.removeSpace('space-1');

    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-thumb.jpg');
    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-status.jpg');
    expect(mockDeleteImage).toHaveBeenCalledTimes(2);
  });

  it('only deletes the image that is present', () => {
    spacesStore$.spaces['space-1'].set(baseSpace({
      image: { id: 'img-thumb', localUri: 'file://local/thumb.jpg', downloadUrl: 'https://example.com/thumb.jpg' },
    }));

    spacesStoreHelpers.removeSpace('space-1');

    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-thumb.jpg');
    expect(mockDeleteImage).toHaveBeenCalledTimes(1);
  });

  it('does not block the local delete when the cloud delete fails', () => {
    mockDeleteImage.mockRejectedValueOnce(new Error('network error'));
    spacesStore$.spaces['space-1'].set(spaceWithBothImages());

    expect(() => spacesStoreHelpers.markAsDeleted('space-1')).not.toThrow();

    expect(spacesStore$.spaces['space-1'].get()?.deletedAt).toBeDefined();
  });

  it('skips cloud deletion when no household id is set', () => {
    setSpacesHouseholdId(null);
    spacesStore$.spaces['space-1'].set(spaceWithBothImages());

    spacesStoreHelpers.removeSpace('space-1');

    expect(mockDeleteImage).not.toHaveBeenCalled();
    expect(spacesStore$.spaces['space-1'].get()).toBeUndefined();
  });
});
