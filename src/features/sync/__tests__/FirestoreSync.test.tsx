import React from 'react';
import { render } from '@testing-library/react-native';
import { FirestoreSync } from '../FirestoreSync';
import { useHousehold } from '../../household';
import { firestoreSync } from '../../../shared/lib/firestore-sync';
import { setItemsHouseholdId, applyRemoteItemChanges } from '../../../entities/item/itemsStore';
import { setSpacesHouseholdId, applyRemoteSpaceChanges } from '../../../entities/space/spacesStore';

jest.mock('../../household', () => ({
  useHousehold: jest.fn(),
}));

jest.mock('../../../shared/lib/firestore-sync', () => ({
  firestoreSync: {
    subscribe: jest.fn(),
    unsubscribeAll: jest.fn(),
  },
}));

jest.mock('../../../entities/item/itemsStore', () => ({
  setItemsHouseholdId: jest.fn(),
  applyRemoteItemChanges: jest.fn(),
}));

jest.mock('../../../entities/space/spacesStore', () => ({
  setSpacesHouseholdId: jest.fn(),
  applyRemoteSpaceChanges: jest.fn(),
}));

jest.mock('../../items/repairMissingCloudImages', () => ({
  repairMissingCloudImages: jest.fn(),
}));

const mockUseHousehold = useHousehold as jest.Mock;

describe('FirestoreSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('subscribes to items and spaces when a household is active', () => {
    mockUseHousehold.mockReturnValue({
      household: { id: 'household-1' },
      status: 'active',
    });

    render(<FirestoreSync />);

    expect(setItemsHouseholdId).toHaveBeenCalledWith('household-1');
    expect(setSpacesHouseholdId).toHaveBeenCalledWith('household-1');
    expect(firestoreSync.subscribe).toHaveBeenCalledTimes(2);
    expect(firestoreSync.subscribe).toHaveBeenCalledWith('household-1', 'items', expect.any(Function));
    expect(firestoreSync.subscribe).toHaveBeenCalledWith('household-1', 'spaces', expect.any(Function));
  });

  it('routes remote changes into the stores', () => {
    mockUseHousehold.mockReturnValue({
      household: { id: 'household-1' },
      status: 'active',
    });

    render(<FirestoreSync />);

    const itemsCallback = (firestoreSync.subscribe as jest.Mock).mock.calls.find(
      (call) => call[1] === 'items'
    )[2];
    const spacesCallback = (firestoreSync.subscribe as jest.Mock).mock.calls.find(
      (call) => call[1] === 'spaces'
    )[2];

    const itemChanges = [{ type: 'added', docId: 'item-1', data: null }];
    const spaceChanges = [{ type: 'added', docId: 'space-1', data: null }];
    itemsCallback(itemChanges);
    spacesCallback(spaceChanges);

    expect(applyRemoteItemChanges).toHaveBeenCalledWith(itemChanges);
    expect(applyRemoteSpaceChanges).toHaveBeenCalledWith(spaceChanges);
  });

  it('unsubscribes and clears household ids when the household goes inactive', () => {
    mockUseHousehold.mockReturnValue({
      household: { id: 'household-1' },
      status: 'active',
    });
    const { rerender } = render(<FirestoreSync />);
    jest.clearAllMocks();

    mockUseHousehold.mockReturnValue({ household: null, status: 'inactive' });
    rerender(<FirestoreSync />);

    expect(firestoreSync.unsubscribeAll).toHaveBeenCalledTimes(1);
    expect(setItemsHouseholdId).toHaveBeenCalledWith(null);
    expect(setSpacesHouseholdId).toHaveBeenCalledWith(null);
  });

  it('unsubscribes on unmount while active', () => {
    mockUseHousehold.mockReturnValue({
      household: { id: 'household-1' },
      status: 'active',
    });
    const { unmount } = render(<FirestoreSync />);
    jest.clearAllMocks();

    unmount();

    expect(firestoreSync.unsubscribeAll).toHaveBeenCalledTimes(1);
    expect(setItemsHouseholdId).toHaveBeenCalledWith(null);
    expect(setSpacesHouseholdId).toHaveBeenCalledWith(null);
  });
});
