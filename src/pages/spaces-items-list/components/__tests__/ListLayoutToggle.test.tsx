import { render, screen, userEvent } from '@testing-library/react-native';
import { ListLayoutToggle } from '../ListLayoutToggle';

jest.mock('../../../../shared/lib/file-logger', () => ({ logger: { error: jest.fn(), info: jest.fn() } }));

describe('ListLayoutToggle', () => {
  it('should mark only the current layout as selected', () => {
    render(<ListLayoutToggle layout="large" onChange={jest.fn()} />);

    expect(screen.getByTestId('list-layout-large').props.accessibilityState).toEqual({ selected: true });
    expect(screen.getByTestId('list-layout-compact').props.accessibilityState).toEqual({ selected: false });
    expect(screen.getByTestId('list-layout-grid').props.accessibilityState).toEqual({ selected: false });
  });

  it('should call onChange with the pressed layout', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<ListLayoutToggle layout="compact" onChange={onChange} />);

    await user.press(screen.getByTestId('list-layout-grid'));

    expect(onChange).toHaveBeenCalledWith('grid');
  });
});
