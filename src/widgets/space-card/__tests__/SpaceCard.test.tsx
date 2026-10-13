import { render, screen, fireEvent } from '@testing-library/react-native';
import { SpaceCard } from '../SpaceCard';
import type { StoredSpace } from '../../../entities/space/spacesStore';

// Mock the logger
jest.mock('../../../shared/lib/file-logger', () => ({
  logger: {
    info: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock spacesStoreHelpers and spacesStore$ (read by useItemCount via quantity-hooks)
jest.mock('../../../entities/space/spacesStore', () => ({
  spacesStoreHelpers: {
    updateSpace: jest.fn(),
  },
  spacesStore$: {
    spaces: {
      get: jest.fn(() => ({})),
    },
  },
}));

// Mock the Firebase boundary — itemsStore (via quantity-hooks) transitively imports it,
// and initFirebase() throws at import time without real env vars
jest.mock('../../../shared/lib/firebase', () => ({
  db: {},
  auth: {},
  storage: {},
}));

describe('SpaceCard', () => {
  const mockSpace: StoredSpace = {
    id: 'space-1',
    visibleId: '42',
    name: 'Kitchen',
    createdAt: '2025-01-15T00:00:00.000Z',
  };

  const mockOnPress = jest.fn();
  const mockOnLongPress = jest.fn();
  const mockOnImagePress = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render space card without parentPath when prop is undefined', () => {
    // Arrange & Act
    render(
      <SpaceCard
        space={mockSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        parentPath={undefined}
      />
    );

    // Assert
    expect(screen.getByText('Kitchen')).toBeTruthy();
    expect(screen.getByText('ID 42')).toBeTruthy();
    expect(screen.queryByText(/In:/)).toBeNull();
  });

  it('should render space card with parentPath when prop is provided', () => {
    // Arrange & Act
    render(
      <SpaceCard
        space={mockSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        parentPath="Garage"
      />
    );

    // Assert
    expect(screen.getByText('Kitchen')).toBeTruthy();
    expect(screen.getByText(/In: Garage/)).toBeTruthy();
  });

  it('should render parent path with correct icon and text formatting', () => {
    // Arrange & Act
    render(
      <SpaceCard
        space={mockSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        parentPath="House → Garage"
      />
    );

    // Assert
    expect(screen.getByTestId('space-parent-icon')).toBeTruthy();
    expect(screen.getByText('In: House → Garage')).toBeTruthy();
  });

  it('should not render parentPath container when parentPath is empty string', () => {
    // Arrange & Act
    render(
      <SpaceCard
        space={mockSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        parentPath=""
      />
    );

    // Assert
    expect(screen.getByText('Kitchen')).toBeTruthy();
    expect(screen.queryByText(/In:/)).toBeNull();
    expect(screen.queryByTestId('space-parent-icon')).toBeNull();
  });

  it('should call onPress callback with space when card is pressed', () => {
    // Arrange
    render(
      <SpaceCard
        space={mockSpace}
        onPress={mockOnPress}
        onLongPress={mockOnLongPress}
        onImagePress={mockOnImagePress}
        parentPath={undefined}
      />
    );

    // Act
    const touchable = screen.getByText('Kitchen').parent?.parent;
    fireEvent.press(touchable!);

    // Assert
    expect(mockOnPress).toHaveBeenCalledTimes(1);
    expect(mockOnPress).toHaveBeenCalledWith(mockSpace);
  });
});
