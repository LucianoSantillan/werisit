import { Item } from '../../entities';
import * as Crypto from 'expo-crypto';
import { itemsStoreHelpers, StoredItem } from '../../entities/item/itemsStore';
import type { ImageRef } from '../../shared/lib/firebase-image-storage';

export interface CreateItemInput {
  name: string;
  description?: string;
  images?: string[];
  tags?: string[];
  deletableDate?: Date;
  quantity: number;
  spaceId?: string;
}

export interface UpdateItemInput {
  name: string;
  description?: string;
  images?: string[];
  tags?: string[];
  deletableDate?: Date;
  quantity: number;
  retired: boolean;
}

/**
 * Creates an item aggregate and persists it to the store
 */
export async function createAndPersistItem(input: CreateItemInput): Promise<StoredItem> {
  const item = await Item.create({
    name: input.name,
    description: input.description,
    images: input.images,
    tags: input.tags,
    deletableDate: input.deletableDate,
    quantity: input.quantity,
  });

  const itemJson = item.toJSON();
  const itemToSave: StoredItem = {
    ...itemJson,
    images: itemJson.images?.map((uri: string): ImageRef => ({
      id: Crypto.randomUUID(),
      localUri: uri,
      downloadUrl: null,
    })),
    spaceId: input.spaceId,
    createdAt: new Date().toISOString(),
    deletableDate: input.deletableDate?.toISOString(),
  };

  itemsStoreHelpers.addItem(itemToSave);

  return itemToSave;
}

/**
 * Updates an existing item in the store, reusing existing ImageRefs when the
 * local URI is unchanged.
 */
export async function updateAndPersistItem(itemId: string, input: UpdateItemInput): Promise<void> {
  const existingItem = itemsStoreHelpers.getItem(itemId);
  const imageRefs = input.images?.map((uri) => {
    const existing = existingItem?.images?.find((img) => img.localUri === uri);
    return existing || { id: Crypto.randomUUID(), localUri: uri, downloadUrl: null };
  });

  itemsStoreHelpers.updateItem(itemId, {
    name: input.name,
    description: input.description,
    images: imageRefs,
    tags: input.tags,
    deletableDate: input.deletableDate?.toISOString(),
    retired: input.retired,
    quantity: input.quantity,
  });
}
