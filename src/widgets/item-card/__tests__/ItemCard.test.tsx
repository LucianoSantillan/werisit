import React from 'react';
import { Image } from 'react-native';
import { render, screen, act } from '@testing-library/react-native';
import { userEvent } from '@testing-library/react-native';
import { ItemCard } from '../ItemCard';
import { StoredItem } from '../../../entities/item/itemsStore';

// Mock dependencies
jest.mock('../../../shared/lib/file-logger', () => ({
  logger: {
    error: jest.fn(),
    info: jest.fn(),
  },
}));

jest.mock('../../../entities/space/location-helpers', () => ({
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
  const mockOnOpenActions = jest.fn();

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
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert
    expect(screen.getByText('Where?')).toBeTruthy();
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
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert
    expect(screen.queryByText('Where?')).toBeNull();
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
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert initial state - modal should be closed
    expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ visible: false })
    );

    // Act - press the location button
    const locationButton = screen.getByText('Where?');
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
        onOpenActions={mockOnOpenActions}
      />
    );

    // Act - open the modal first
    const locationButton = screen.getByText('Where?');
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

  it('should render the kebab menu button', () => {
    // Act
    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert
    expect(screen.getByText('⋮')).toBeTruthy();
  });

  it('should call onOpenActions when kebab button is tapped', async () => {
    // Arrange
    const user = userEvent.setup();

    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onOpenActions={mockOnOpenActions}
      />
    );

    // Act
    const kebabButton = screen.getByText('⋮');
    await user.press(kebabButton);

    // Assert
    expect(mockOnOpenActions).toHaveBeenCalledWith(baseItem);
    expect(mockOnPress).not.toHaveBeenCalled();
  });

  it('should hide the kebab menu button in selection mode', () => {
    // Act
    render(
      <ItemCard
        item={baseItem}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onOpenActions={mockOnOpenActions}
        selectionMode
      />
    );

    // Assert
    expect(screen.queryByText('⋮')).toBeNull();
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
        onOpenActions={mockOnOpenActions}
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
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert
    expect(screen.queryByText('fragile')).toBeNull();
    expect(screen.queryByText('kitchen')).toBeNull();
  });

  it('should render the thumbnail with a cover fill so non-square images stay centered and gapless', () => {
    // Arrange
    const itemWithImage: StoredItem = {
      ...baseItem,
      images: [{ id: 'img-1', localUri: 'file://mock/photo.jpg', downloadUrl: 'https://mock/photo.jpg' }],
    };

    // Act
    render(
      <ItemCard
        item={itemWithImage}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        onOpenActions={mockOnOpenActions}
      />
    );

    // Assert
    const image = screen.UNSAFE_getByType(Image);
    const flatStyle = Array.isArray(image.props.style)
      ? Object.assign({}, ...image.props.style)
      : image.props.style;
    expect(flatStyle.resizeMode).toBe('cover');
  });

  describe('layouts', () => {
    const itemWithSpace: StoredItem = { ...baseItem, spaceId: 'space-1' };

    it('should render the grid layout with an icon-only location button', async () => {
      const user = userEvent.setup();
      render(
        <ItemCard
          item={itemWithSpace}
          layout="grid"
          onPress={mockOnPress}
          onLongPress={mockOnLongPress}
          onImagePress={mockOnImagePress}
          onOpenActions={mockOnOpenActions}
        />
      );

      expect(screen.getByText('Test Item')).toBeTruthy();
      expect(screen.queryByText('Where?')).toBeNull();

      await user.press(screen.getByLabelText('Where?'));

      expect(mockLocationHierarchyModal).toHaveBeenLastCalledWith(
        expect.objectContaining({ visible: true })
      );
    });

    it('should open the item actions menu from the grid layout', async () => {
      const user = userEvent.setup();
      render(
        <ItemCard
          item={baseItem}
          layout="grid"
          onPress={mockOnPress}
          onLongPress={mockOnLongPress}
          onImagePress={mockOnImagePress}
          onOpenActions={mockOnOpenActions}
        />
      );

      await user.press(screen.getByText('⋮'));

      expect(mockOnOpenActions).toHaveBeenCalledWith(baseItem);
      expect(mockOnPress).not.toHaveBeenCalled();
    });

    it('should render a larger image in the large layout', () => {
      const itemWithImage: StoredItem = {
        ...baseItem,
        images: [{ id: 'img-1', localUri: 'file:///img.jpg' }] as StoredItem['images'],
      };
      render(
        <ItemCard
          item={itemWithImage}
          layout="large"
          onPress={mockOnPress}
          onLongPress={mockOnLongPress}
          onImagePress={mockOnImagePress}
          onOpenActions={mockOnOpenActions}
        />
      );

      const image = screen.UNSAFE_getByType(Image);
      expect(image.props.style).toEqual(expect.objectContaining({ width: 112, height: 112 }));
    });
  });
});
