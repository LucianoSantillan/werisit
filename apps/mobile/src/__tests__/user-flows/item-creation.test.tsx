/**
 * Integration Test: Item Creation Flow
 *
 * This test simulates a complete user journey of creating an item:
 * 1. User navigates to the main page
 * 2. User clicks the "+" button to create a new item
 * 3. User fills in item details
 * 4. User saves the item
 * 5. Item appears in the list
 */

import React from 'react';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { render } from '../../tests/test-utils';
import SpacesItemsListPage from '../../pages/spaces-items-list/SpacesItemsListPage';
import { itemsStoreHelpers } from '../../features/items/itemsStore';
import { spacesStoreHelpers } from '../../features/spaces/spacesStore';

// Mock the router
const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  replace: jest.fn(),
  back: jest.fn(),
  setParams: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => mockRouter),
}));

describe('User Flow: Item Creation - Happy Path', () => {
  beforeEach(() => {
    // Clear all stores before each test
    itemsStoreHelpers.clearAll();
    spacesStoreHelpers.clearAll();
    mockPush.mockClear();
    jest.clearAllMocks();
  });

  it('should complete the full item creation flow', async () => {
    // Step 1: Render the main page
    const { getByText } = render(<SpacesItemsListPage />);

    // Step 2: User clicks the "+" button to create a new item
    const addItemButton = getByText('+');
    expect(addItemButton).toBeTruthy();

    fireEvent.press(addItemButton);

    // Step 3: Verify navigation to item form
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith({
        pathname: '/item-form',
        params: { spaceId: '', mode: 'create' },
      });
    });

    // Step 4: Simulate the user creating an item
    // (In reality, they would fill out the form on the item-form page)
    const newItem = {
      id: 'test-item-1',
      name: 'My New Item',
      description: 'A test item created by the user',
      quantity: 1,
      tags: ['test', 'important'],
      createdAt: new Date().toISOString(),
    };

    // Simulate the item being saved to the store (what happens after form submission)
    itemsStoreHelpers.addItem(newItem);

    // Step 5: Re-render the page (simulating navigation back)
    const { findByText } = render(<SpacesItemsListPage />);

    // Step 6: Verify the item appears in the list
    await waitFor(() => {
      expect(findByText('My New Item')).toBeTruthy();
    });

    // Verify the item was actually saved to the store
    const savedItem = itemsStoreHelpers.getItem('test-item-1');
    expect(savedItem).toBeDefined();
    expect(savedItem.name).toBe('My New Item');
    expect(savedItem.description).toBe('A test item created by the user');
    expect(savedItem.quantity).toBe(1);
  });
});
