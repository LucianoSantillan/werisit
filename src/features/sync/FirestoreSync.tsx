/**
 * FirestoreSync — Initialization component for Firestore real-time sync.
 *
 * Renders nothing. Sits inside the provider tree (after HouseholdProvider)
 * and manages Firestore subscriptions for items and spaces.
 *
 * Responsibilities:
 *   1. Sets householdId on both stores so pushes know where to write
 *   2. Subscribes to Firestore onSnapshot for items & spaces
 *   3. Routes remote changes into the stores via applyRemote*Changes
 *   4. Cleans up listeners on unmount or household change
 */

import { useEffect } from 'react';
import { useHousehold } from '../household';
import { firestoreSync } from '../../shared/lib/firestore-sync';
import type { StoredItem } from '../../entities/item/itemsStore';
import type { StoredSpace } from '../../entities/space/spacesStore';
import { setItemsHouseholdId, applyRemoteItemChanges } from '../../entities/item/itemsStore';
import { setSpacesHouseholdId, applyRemoteSpaceChanges } from '../../entities/space/spacesStore';
import { repairMissingCloudImages } from '../items/repairMissingCloudImages';

export function FirestoreSync() {
  const { household, status } = useHousehold();
  const householdId = status === 'active' && household ? household.id : null;

  useEffect(() => {
    if (!householdId) {
      setItemsHouseholdId(null);
      setSpacesHouseholdId(null);
      return;
    }

    // Set householdId on stores so local pushes know the target
    setItemsHouseholdId(householdId);
    setSpacesHouseholdId(householdId);

    repairMissingCloudImages(householdId);

    // Subscribe to items
    firestoreSync.subscribe<StoredItem>(householdId, 'items', (changes) => {
      applyRemoteItemChanges(changes);
    });

    // Subscribe to spaces
    firestoreSync.subscribe<StoredSpace>(householdId, 'spaces', (changes) => {
      applyRemoteSpaceChanges(changes);
    });

    if (__DEV__) {
      console.log('[FirestoreSync] Subscriptions active for household:', householdId);
    }

    // Cleanup on unmount or household change
    return () => {
      firestoreSync.unsubscribeAll();
      setItemsHouseholdId(null);
      setSpacesHouseholdId(null);
    };
  }, [householdId]);

  return null;
}
