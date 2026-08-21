jest.mock('../../../shared/lib/image-operations', () => ({
  deleteImageFile: jest.fn(),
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
  },
  localImageExists: jest.fn(),
}));

jest.mock('../../../shared/lib/firestore-sync', () => ({
  isRemoteUpdate: { value: false },
  firestoreSync: {
    pushDocument: jest.fn(),
    deleteDocument: jest.fn(),
  },
}));

jest.mock('../../utils/imageMigration', () => ({
  migrateSpaceImage: jest.fn((image) => image),
}));

import { spacesStore$, applyRemoteSpaceChanges, StoredSpace } from '../spacesStore';
import { localImageExists } from '../../../shared/lib/firebase-image-storage';
import { isRemoteUpdate } from '../../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../../shared/lib/firestore-sync';

const mockLocalImageExists = localImageExists as jest.Mock;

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
