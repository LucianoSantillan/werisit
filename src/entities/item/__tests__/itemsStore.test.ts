jest.mock('../../../features/notifications', () => ({
  scheduleItemExpirationNotification: jest.fn(),
  cancelItemNotification: jest.fn(),
}));

jest.mock('../../../shared/lib/image-operations', () => ({
  deleteImageFiles: jest.fn(),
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
  migrateItemImages: jest.fn((images) => images),
}));

import { itemsStore$, applyRemoteItemChanges, StoredItem } from '../itemsStore';
import { localImageExists } from '../../../shared/lib/firebase-image-storage';
import { isRemoteUpdate } from '../../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../../shared/lib/firestore-sync';

const mockLocalImageExists = localImageExists as jest.Mock;

function baseItem(overrides: Partial<StoredItem> = {}): StoredItem {
  return {
    id: 'item-1',
    name: 'Test Item',
    createdAt: '2025-01-15T00:00:00.000Z',
    quantity: 1,
    ...overrides,
  };
}

describe('applyRemoteItemChanges', () => {
  beforeEach(() => {
    itemsStore$.items.set({});
    jest.clearAllMocks();
  });

  it('sets an item as-is when there is no local counterpart', () => {
    const remoteItem = baseItem({ name: 'Remote Item' });
    const change: RemoteChange<StoredItem> = { type: 'added', docId: 'item-1', data: remoteItem };

    applyRemoteItemChanges([change]);

    expect(itemsStore$.items['item-1'].get()).toEqual(remoteItem);
  });

  it('preserves the local image localUri when the image already exists on device', () => {
    const localItem = baseItem({
      images: [{ id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: null }],
    });
    itemsStore$.items['item-1'].set(localItem);
    mockLocalImageExists.mockReturnValue(true);

    const remoteItem = baseItem({
      images: [{ id: 'img-1', localUri: '', downloadUrl: 'https://example.com/img-1.jpg' }],
    });
    const change: RemoteChange<StoredItem> = { type: 'modified', docId: 'item-1', data: remoteItem };

    applyRemoteItemChanges([change]);

    const stored = itemsStore$.items['item-1'].get();
    expect(stored?.images?.[0]).toEqual({
      id: 'img-1',
      localUri: 'file://local/img-1.jpg',
      downloadUrl: 'https://example.com/img-1.jpg',
    });
  });

  it('takes the remote image as-is when it does not exist locally yet', () => {
    const localItem = baseItem({
      images: [{ id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: null }],
    });
    itemsStore$.items['item-1'].set(localItem);
    mockLocalImageExists.mockReturnValue(false);

    const remoteItem = baseItem({
      images: [{ id: 'img-1', localUri: '', downloadUrl: 'https://example.com/img-1.jpg' }],
    });
    const change: RemoteChange<StoredItem> = { type: 'modified', docId: 'item-1', data: remoteItem };

    applyRemoteItemChanges([change]);

    const stored = itemsStore$.items['item-1'].get();
    expect(stored?.images?.[0]).toEqual({
      id: 'img-1',
      localUri: '',
      downloadUrl: 'https://example.com/img-1.jpg',
    });
  });

  it('deletes the item on a removed change', () => {
    itemsStore$.items['item-1'].set(baseItem());
    const change: RemoteChange<StoredItem> = { type: 'removed', docId: 'item-1', data: null };

    applyRemoteItemChanges([change]);

    expect(itemsStore$.items['item-1'].get()).toBeUndefined();
  });

  it('resets isRemoteUpdate to false even if applying a change throws', () => {
    // 'removed' on a docId with no entry — Legend State's .delete() on a
    // missing key is a no-op, so force a throw via a malformed change instead.
    const badChange = { type: 'modified', docId: 'item-1', data: null } as unknown as RemoteChange<StoredItem>;

    expect(() => applyRemoteItemChanges([badChange])).toThrow();
    expect(isRemoteUpdate.value).toBe(false);
  });
});
