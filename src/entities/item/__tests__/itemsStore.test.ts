jest.mock('../../../features/notifications', () => ({
  scheduleItemExpirationNotification: jest.fn(),
  cancelItemNotification: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../../shared/lib/image-operations', () => ({
  deleteImageFiles: jest.fn(() => Promise.resolve()),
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
  migrateItemImages: jest.fn((images) => images),
}));

import { itemsStore$, itemsStoreHelpers, setItemsHouseholdId, applyRemoteItemChanges, StoredItem } from '../itemsStore';
import { imageStorage, localImageExists } from '../../../shared/lib/firebase-image-storage';
import { isRemoteUpdate } from '../../../shared/lib/firestore-sync';
import type { RemoteChange } from '../../../shared/lib/firestore-sync';

const mockLocalImageExists = localImageExists as jest.Mock;
const mockDeleteImage = imageStorage.deleteImage as jest.Mock;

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

describe('itemsStoreHelpers cloud image cleanup', () => {
  const itemWithImages = () =>
    baseItem({
      images: [
        { id: 'img-1', localUri: 'file://local/img-1.jpg', downloadUrl: 'https://example.com/img-1.jpg' },
        { id: 'img-2', localUri: 'file://local/img-2.jpg', downloadUrl: 'https://example.com/img-2.jpg' },
      ],
    });

  beforeEach(() => {
    itemsStore$.items.set({});
    jest.clearAllMocks();
    setItemsHouseholdId('household-1');
  });

  afterEach(() => {
    setItemsHouseholdId(null);
  });

  it('deletes each image from Cloud Storage on soft delete', () => {
    itemsStore$.items['item-1'].set(itemWithImages());

    itemsStoreHelpers.markAsDeleted('item-1');

    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-1.jpg');
    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-2.jpg');
    expect(mockDeleteImage).toHaveBeenCalledTimes(2);
  });

  it('deletes each image from Cloud Storage on hard delete', () => {
    itemsStore$.items['item-1'].set(itemWithImages());

    itemsStoreHelpers.removeItem('item-1');

    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-1.jpg');
    expect(mockDeleteImage).toHaveBeenCalledWith('households/household-1/images/img-2.jpg');
    expect(mockDeleteImage).toHaveBeenCalledTimes(2);
  });

  it('does not block the local delete when the cloud delete fails', () => {
    mockDeleteImage.mockRejectedValueOnce(new Error('network error'));
    itemsStore$.items['item-1'].set(itemWithImages());

    expect(() => itemsStoreHelpers.markAsDeleted('item-1')).not.toThrow();

    expect(itemsStore$.items['item-1'].get()?.deletedAt).toBeDefined();
  });

  it('skips cloud deletion when no household id is set', () => {
    setItemsHouseholdId(null);
    itemsStore$.items['item-1'].set(itemWithImages());

    itemsStoreHelpers.removeItem('item-1');

    expect(mockDeleteImage).not.toHaveBeenCalled();
    expect(itemsStore$.items['item-1'].get()).toBeUndefined();
  });
});
