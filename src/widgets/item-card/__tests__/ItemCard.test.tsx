import React from 'react';
import { render, screen, act } from '@testing-library/react-native';
import { userEvent } from '@testing-library/react-native';
import { ItemCard } from '../ItemCard';
import { StoredItem } from '../../../features/items/itemsStore';

// Mock dependencies
jest.mock('../../../shared/lib/file-logger', () => ({
  logger: {
    error: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('../../../shared/lib/location-helpers', () => ({
  getLocationHierarchy: jest.fn(() => []),
}));

const mockLocationHierarchyModal = jest.fn<null, [any]>(() => null);
jest.mock('../../location-hierarchy-modal/LocationHierarchyModal', () => ({
  LocationHierarchyModal: (props: any) => {
    mockLocationHierarchyModal(props);
    return null;
  },
}));

describe('ItemCard', () => {
  const mockOnPress = jest.fn();
  const mockOnLongPress = jest.fn();
  const mockOnImagePress = jest.fn();

  const baseItem: StoredItem = {
    id: 'item-1',
    name: 'Test Item',
    createdAt: '2025-01-15T00:00:00.000Z',
    quantity: 10,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocationHierarchyModal.mockClear();
  });

  it('should render location button when item has spaceId', () => {
    // Arrange
    const itemWithSpace: StoredItem = {
      ...baseItem,
      spaceId: 'space-1',
    };

    // Act
    render(
      <ItemCard
        item={itemWithSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Assert
    expect(screen.getByText('View Location')).toBeTruthy();
    expect(screen.getByText('📍')).toBeTruthy();
  });

  it('should not render location button when item has no spaceId', () => {
    // Arrange - baseItem has no spaceId

    // Act
    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Assert
    expect(screen.queryByText('View Location')).toBeNull();
    expect(screen.queryByText('📍')).toBeNull();
  });

  it('should open LocationHierarchyModal when location button is pressed', async () => {
    // Arrange
    const user = userEvent.setup();
    const itemWithSpace: StoredItem = {
      ...baseItem,
      spaceId: 'space-1',
    };

    render(
      <ItemCard
        item={itemWithSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Assert initial state - modal should be closed
    expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false })
    );

    // Act - press the location button
    const locationButton = screen.getByText('View Location');
    await user.press(locationButton);

    // Assert - modal should now be open
    expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: true })
    );
  });

  it('should close modal when onClose callback is triggered', async () => {
    // Arrange
    const user = userEvent.setup();
    const itemWithSpace: StoredItem = {
      ...baseItem,
      spaceId: 'space-1',
    };

    render(
      <ItemCard
        item={itemWithSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Act - open the modal first
    const locationButton = screen.getByText('View Location');
    await user.press(locationButton);

    // Assert - modal should be open
    expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: true })
    );

    // Act - trigger the onClose callback
    const openCall = mockLocationHierarchyModal.mock.calls.find(call => call[0]?.visible === true);
    if (!openCall) {
      throw new Error('No open modal call found');
    }
    const onCloseCallback = openCall[0].onClose;

    // Call onClose within act to ensure state updates are processed
    act(() => {
      onCloseCallback();
    });

    // Assert - modal should now be closed
    expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false })
    );
  });

  it('should render Edit button with icon and label when quantity controls are shown', () => {
    // Arrange
    const mockOnQuantityIncrement = jest.fn();
    const mockOnQuantityDecrement = jest.fn();

    // Act
    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onQuantityIncrement={mockOnQuantityIncrement}
        onQuantityDecrement={mockOnQuantityDecrement}
      />
    );

    // Assert
    expect(screen.getByText('Edit')).toBeTruthy();
    expect(screen.getByText('✎')).toBeTruthy();
  });

  it('should call onPress when Edit button is tapped, without triggering -/+ handlers', async () => {
    // Arrange
    const user = userEvent.setup();
    const mockOnQuantityIncrement = jest.fn();
    const mockOnQuantityDecrement = jest.fn();

    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onQuantityIncrement={mockOnQuantityIncrement}
        onQuantityDecrement={mockOnQuantityDecrement}
      />
    );

    // Act
    const editButton = screen.getByText('Edit');
    await user.press(editButton);

    // Assert
    expect(mockOnPress).toHaveBeenCalledWith(baseItem);
    expect(mockOnQuantityIncrement).not.toHaveBeenCalled();
    expect(mockOnQuantityDecrement).not.toHaveBeenCalled();
  });

  it('should not render Qty pill or Out of Stock text', () => {
    // Arrange
    const outOfStockItem: StoredItem = { ...baseItem, quantity: 0 };

    // Act
    render(
      <ItemCard
        item={outOfStockItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Assert
    expect(screen.queryByText('Out of Stock')).toBeNull();
    expect(screen.queryByText(/Qty:/)).toBeNull();
  });

  it('should not render tag pills regardless of item.tags', () => {
    // Arrange
    const itemWithTags: StoredItem = { ...baseItem, tags: ['fragile', 'kitchen'] };

    // Act
    render(
      <ItemCard
        item={itemWithTags}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
      />
    );

    // Assert
    expect(screen.queryByText('fragile')).toBeNull();
    expect(screen.queryByText('kitchen')).toBeNull();
  });
});
