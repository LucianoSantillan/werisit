import { createRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react-native';
import { NavigationSection, type NavigationSectionRef } from '../NavigationSection';
import type { StoredSpace } from '../../../../entities/space/spacesStore';

jest.mock('../../../../entities/space/spacesStore', () => ({
  spacesStore$: {
    spaces: {
      get: jest.fn(() => ({
        'space-1': { id: 'space-1', name: 'Garage', parentSpaceId: null },
      })),
    },
  },
}));

jest.mock('../../../../widgets/quantity-hooks', () => ({
  useTotalQuantity: () => 0,
}));

jest.mock('../../../../shared/components/EntityIcons', () => ({
  ItemIcon: () => null,
}));

const garage = { id: 'space-1', name: 'Garage', parentSpaceId: null } as unknown as StoredSpace;

function renderNavigation() {
  const ref = createRef<NavigationSectionRef>();
  const onSpaceChange = jest.fn();
  const onSearchQueryChange = jest.fn();
  render(
    <NavigationSection
      ref={ref}
      onSpaceChange={onSpaceChange}
      onSearchQueryChange={onSearchQueryChange}
      filterType="all"
      filterScope="current"
      onAISearch={jest.fn()}
      isAISearching={false}
    />
  );
  return { ref, onSpaceChange, onSearchQueryChange };
}

describe('NavigationSection.navigateToSpace', () => {
  it('enters the space and clears the search when tapped from search results', () => {
    const { ref, onSpaceChange, onSearchQueryChange } = renderNavigation();

    fireEvent.changeText(screen.getByTestId('search-input'), 'gar');
    // Breadcrumbs are unmounted while searching
    expect(screen.queryByText('Garage')).toBeNull();

    act(() => ref.current?.navigateToSpace(garage));

    expect(onSpaceChange).toHaveBeenLastCalledWith('space-1');
    expect(onSearchQueryChange).toHaveBeenLastCalledWith('');
    expect(screen.getByTestId('search-input').props.value).toBe('');
    // Breadcrumbs remount and rebuild the path to the space
    expect(screen.getByText('Garage')).toBeTruthy();
  });

  it('delegates to Breadcrumbs when not searching', () => {
    const { ref, onSpaceChange } = renderNavigation();

    act(() => ref.current?.navigateToSpace(garage));

    expect(onSpaceChange).toHaveBeenLastCalledWith('space-1');
    expect(screen.getByText('Garage')).toBeTruthy();
  });
});
