import { render, screen, fireEvent } from '@testing-library/react-native';
import { SpaceTreeRow } from '../SpaceTreeRow';

describe('SpaceTreeRow', () => {
  it('renders the name, visible id and the photo when there is one', () => {
    render(<SpaceTreeRow name="Kitchen" visibleId="42" imageUri="file:///kitchen.jpg" onPress={jest.fn()} />);

    expect(screen.getByText('Kitchen')).toBeTruthy();
    expect(screen.getByText('(42)')).toBeTruthy();
    expect(screen.getByTestId('space-tree-row-image').props.source).toEqual({ uri: 'file:///kitchen.jpg' });
  });

  it('falls back to a placeholder without a photo', () => {
    render(<SpaceTreeRow name="Garage" visibleId="7" onPress={jest.fn()} />);

    expect(screen.queryByTestId('space-tree-row-image')).toBeNull();
  });

  it('renders the home emoji for the Home row', () => {
    render(<SpaceTreeRow isHome name="Home" onPress={jest.fn()} />);

    expect(screen.getByText('🏠')).toBeTruthy();
    expect(screen.queryByText(/^\(/)).toBeNull();
  });

  it('renders badges', () => {
    render(<SpaceTreeRow name="Kitchen" badges={['Current location']} dimmed onPress={jest.fn()} />);

    expect(screen.getByText('Current location')).toBeTruthy();
  });

  it('calls onPress when the row is pressed and onToggle only for the chevron', () => {
    const onPress = jest.fn();
    const onToggle = jest.fn();
    render(<SpaceTreeRow name="Kitchen" hasChildren onPress={onPress} onToggle={onToggle} />);

    fireEvent.press(screen.getByTestId('space-tree-row-toggle'));
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText('Kitchen'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows the expand state and hides the chevron for leaf spaces', () => {
    const { rerender } = render(<SpaceTreeRow name="Kitchen" hasChildren isExpanded onPress={jest.fn()} />);
    expect(screen.getByText('▼')).toBeTruthy();

    rerender(<SpaceTreeRow name="Kitchen" onPress={jest.fn()} />);
    expect(screen.queryByTestId('space-tree-row-toggle')).toBeNull();
  });
});
