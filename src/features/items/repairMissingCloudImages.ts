/**
 * ONE-SHOT REPAIR: scans all items for images that exist locally but have no
 * downloadUrl in Firestore, then uploads them and patches the Firestore document.
 *
 * Use when a bug caused images to be saved locally but not uploaded to cloud.
 * To run: uncomment the call in FirestoreSync.tsx, launch the app once, then
 * comment it back out.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { itemsStore$ } from '../../entities/item/itemsStore';
import { imageStorage, localImageExists } from '../../shared/lib/firebase-image-storage';
import { firestoreSync } from '../../shared/lib/firestore-sync';
import type { StoredItem } from '../../entities/item/itemsStore';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';

const REPAIR_DONE_KEY = 'repairMissingCloudImages_done';

function stripLocalUri(images: ImageRef[]): ImageRef[] {
  return images.map(img => ({ id: img.id, localUri: '', downloadUrl: img.downloadUrl }));
}

export async function repairMissingCloudImages(householdId: string): Promise<void> {
  const alreadyDone = await AsyncStorage.getItem(REPAIR_DONE_KEY);
  if (alreadyDone === 'true') {
    if (__DEV__) {
      console.log('[repairMissingCloudImages] Already completed — skipping');
    }
    return;
  }

  const allItems = Object.values(itemsStore$.items.get());
  let totalFixed = 0;

  for (const item of allItems) {
    if (!item.images || item.images.length === 0) continue;

    const missing = item.images.filter(img => localImageExists(img.localUri) && !img.downloadUrl);
    if (missing.length === 0) continue;

    try {
      const results = await Promise.all(
        missing.map(async (img) => {
          try {
            const downloadUrl = await imageStorage.uploadImage(householdId, img.id, img.localUri);
            return { id: img.id, downloadUrl };
          } catch (error) {
            console.error(`[repairMissingCloudImages] Failed to upload image ${img.id}:`, error);
            return null;
          }
        })
      );

      const uploaded = results.filter((r): r is { id: string; downloadUrl: string } => r !== null);
      if (uploaded.length === 0) continue;

      const currentItem = itemsStore$.items[item.id].get();
      if (!currentItem?.images) continue;

      const updatedImages = currentItem.images.map(img => {
        const result = uploaded.find(u => u.id === img.id);
        return result ? { ...img, downloadUrl: result.downloadUrl } : img;
      });

      const updatedItem: StoredItem = { ...currentItem, images: updatedImages };
      itemsStore$.items[item.id].set(updatedItem);

      const firestoreItem = { ...updatedItem, images: stripLocalUri(updatedImages) };
      firestoreSync.pushDocument(householdId, 'items', updatedItem.id, firestoreItem).catch((error) => {
        console.error(`[repairMissingCloudImages] Failed to push item ${updatedItem.id} to Firestore:`, error);
      });

      totalFixed += uploaded.length;
    } catch (error) {
      console.error(`[repairMissingCloudImages] Skipping item "${item.name}" (${item.id}) due to error:`, error);
    }
  }

  await AsyncStorage.setItem(REPAIR_DONE_KEY, 'true');
  if (__DEV__) {
    console.log(`[repairMissingCloudImages] Done — ${totalFixed} image(s) uploaded across ${allItems.length} items`);
  }
}