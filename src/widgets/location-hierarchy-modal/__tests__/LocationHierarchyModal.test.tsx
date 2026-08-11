import React from 'react';
import { Image } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { LocationHierarchyModal } from '../LocationHierarchyModal';
import { StoredSpace } from '../../../features/spaces/spacesStore';

describe('LocationHierarchyModal', () => {
  const mockOnClose = jest.fn();

  const mockSpace: StoredSpace = {
    id: 'space-1',
    name: 'Test Space',
    createdAt: '2025-01-15T00:00:00.000Z',
    visibleId: ''
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render modal title with item name', () => {
    const itemName = 'My Test Item';
    const locationPath = [{ space: mockSpace, isFinal: true }];

    render(
      <LocationHierarchyModal
        visible={true}
        onClose={mockOnClose}
        locationPath={locationPath}
        itemName={itemName}
      />
    );

    expect(screen.getByText('Location: My Test Item')).toBeTruthy();
  });

  it('should display empty state message when locationPath is empty', () => {
    render(
      <LocationHierarchyModal
        visible={true}
        onClose={mockOnClose}
        locationPath={[]}
        itemName="Test Item"
      />
    );

    expect(screen.getByText('No location assigned')).toBeTruthy();
  });

  it('should render all location levels with correct hierarchy order', () => {
    const space1: StoredSpace = { id: 'space-1', name: 'Root Space', createdAt: '2025-01-15T00:00:00.000Z', visibleId: 'RS1' };
    const space2: StoredSpace = { id: 'space-2', name: 'Middle Space', createdAt: '2025-01-15T00:00:00.000Z', visibleId: 'MS2' };
    const space3: StoredSpace = { id: 'space-3', name: 'Final Space', createdAt: '2025-01-15T00:00:00.000Z', visibleId: 'FS3' };

    const locationPath = [
      { space: space1, isFinal: false },
      { space: space2, isFinal: false },
      { space: space3, isFinal: true }
    ];

    render(
      <LocationHierarchyModal
        visible={true}
        onClose={mockOnClose}
        locationPath={locationPath}
        itemName="Test Item"
      />
    );

    expect(screen.getByText('Root Space')).toBeTruthy();
    expect(screen.getByText('Middle Space')).toBeTruthy();
    expect(screen.getByText('Final Space')).toBeTruthy();
    expect(screen.getByText('Level 1')).toBeTruthy();
    expect(screen.getByText('Level 2')).toBeTruthy();
    expect(screen.getByText('Level 3')).toBeTruthy();
  });

  it('should mark only the last location level as final', () => {
    const space1: StoredSpace = { id: 'space-1', name: 'Root Space', createdAt: '2025-01-15T00:00:00.000Z', visibleId: '' };
    const space2: StoredSpace = { id: 'space-2', name: 'Final Space', createdAt: '2025-01-15T00:00:00.000Z', visibleId: '' };

    const locationPath = [
      { space: space1, isFinal: false },
      { space: space2, isFinal: true }
    ];

    render(
      <LocationHierarchyModal
        visible={true}
        onClose={mockOnClose}
        locationPath={locationPath}
        itemName="Test Item"
      />
    );

    const finalBadges = screen.queryAllByText('Final Location');
    expect(finalBadges).toHaveLength(1);
  });

  it('should display space image when available and hide when not available', () => {
    const spaceWithImage: StoredSpace = { id: 'space-1', name: 'Space With Image', createdAt: '2025-01-15T00:00:00.000Z', visibleId: '', image: { id: 'img-1', localUri: 'https://example.com/image.jpg', downloadUrl: null } };
    const spaceWithoutImage: StoredSpace = { id: 'space-2', name: 'Space Without Image', createdAt: '2025-01-15T00:00:00.000Z', visibleId: '' };

    const locationPath = [
      { space: spaceWithImage, isFinal: false },
      { space: spaceWithoutImage, isFinal: true }
    ];

    const { UNSAFE_getAllByType } = render(
      <LocationHierarchyModal
        visible={true}
        onClose={mockOnClose}
        locationPath={locationPath}
        itemName="Test Item"
      />
    );

    const images = UNSAFE_getAllByType(Image);
    expect(images).toHaveLength(1);
    expect(images[0].props.source).toEqual({ uri: 'https://example.com/image.jpg' });
  });
});
