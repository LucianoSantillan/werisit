/**
 * Persisted user preference for how the spaces/items list is laid out.
 */

import { observable } from '@legendapp/state';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from './file-logger';

export type ListLayout = 'compact' | 'large' | 'grid';

export const LIST_LAYOUTS: readonly ListLayout[] = ['compact', 'large', 'grid'];

export const DEFAULT_LIST_LAYOUT: ListLayout = 'compact';

const STORAGE_KEY = 'listLayoutPreference';

export const listLayout$ = observable<ListLayout>(DEFAULT_LIST_LAYOUT);

export function isListLayout(value: unknown): value is ListLayout {
  return typeof value === 'string' && (LIST_LAYOUTS as readonly string[]).includes(value);
}

AsyncStorage.getItem(STORAGE_KEY)
  .then((stored) => {
    if (isListLayout(stored)) {
      listLayout$.set(stored);
    }
  })
  .catch((error) => {
    logger.error('[list-layout] Failed to load layout preference', { error });
  });

export function setListLayout(layout: ListLayout): void {
  listLayout$.set(layout);
  AsyncStorage.setItem(STORAGE_KEY, layout).catch((error) => {
    logger.error('[list-layout] Failed to save layout preference', { error });
  });
}

/** Number of cards per row for a layout. */
export function getLayoutColumns(layout: ListLayout): number {
  return layout === 'grid' ? 2 : 1;
}
