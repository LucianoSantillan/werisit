/**
 * Development Hook: Fake Data Prompt
 * Prompts developer to populate fake data on app startup (development only)
 */

import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import Constants from 'expo-constants';
import { itemsStoreHelpers } from '../features/items/itemsStore';
import { spacesStoreHelpers } from '../features/spaces/spacesStore';
import { generateFakeSpaces, generateFakeItems } from './fakeDataGenerator';

const FAKE_DATA_PROMPT_KEY = '@fakeDataPrompted';

/**
 * Hook that shows fake data prompt on app startup in development mode
 * Only runs once per app session
 */
export function useFakeDataPrompt() {
  const hasPrompted = useRef(false);

  useEffect(() => {
    // Only run in development mode
    const IS_DEBUG = Constants.expoConfig?.name?.includes('debug') || __DEV__;

    if (!IS_DEBUG || hasPrompted.current) {
      return;
    }

    hasPrompted.current = true;

    // Small delay to ensure app is ready
    const timer = setTimeout(() => {
      showFakeDataPrompt();
    }, 500);

    return () => clearTimeout(timer);
  }, []);
}

/**
 * Show alert prompt asking if user wants to populate fake data
 */
function showFakeDataPrompt() {
  Alert.alert(
    'Development Mode',
    'Do you want to populate fake test data?\n\n' +
    '• 30-40 items\n' +
    '• 8-10 spaces (3-level hierarchy)\n' +
    '• Spanish/English test data',
    [
      {
        text: 'No',
        style: 'cancel',
        onPress: () => {
          console.log('Starting with empty database...');
        },
      },
      {
        text: 'Yes',
        onPress: async () => {
          console.log('Populating fake data...');
          await populateFakeData();
          console.log('Fake data populated successfully!');
        },
      },
    ],
    { cancelable: false } // Prevent dismissing without choosing
  );
}

/**
 * Populate comprehensive fake test data
 * Clears existing data first to ensure clean slate
 */
async function populateFakeData() {
  try {
    // Clear existing data
    console.log('Clearing existing data...');
    itemsStoreHelpers.clearAll();
    spacesStoreHelpers.clearAll();

    // Generate spaces first (items need space references)
    console.log('Generating spaces...');
    const spaces = await generateFakeSpaces();

    // Add spaces to store
    for (const space of spaces) {
      spacesStoreHelpers.addSpace(space);
    }
    console.log(`Created ${spaces.length} spaces`);

    // Generate items
    console.log('Generating items...');
    const items = await generateFakeItems(spaces);

    // Add items to store
    for (const item of items) {
      itemsStoreHelpers.addItem(item);
    }
    console.log(`Created ${items.length} items`);

    // Count unique tags
    const allTags = new Set<string>();
    items.forEach(item => {
      item.tags?.forEach(tag => allTags.add(tag));
    });
    console.log(`Created ${allTags.size} unique tags`);

  } catch (error) {
    console.error('Error populating fake data:', error);
    Alert.alert(
      'Error',
      'Failed to populate fake data. Starting with empty database.',
      [{ text: 'OK' }]
    );
  }
}
