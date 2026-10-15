import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AlertProvider, useAlert, type AlertConfig } from '../AlertContext';

let showAlert: (config: AlertConfig) => void;

function Capture() {
  showAlert = useAlert().showAlert;
  return <Text>child</Text>;
}

const renderProvider = () =>
  render(
    <AlertProvider>
      <Capture />
    </AlertProvider>,
  );

describe('AlertProvider', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('shows the alert and runs onAction when the action is pressed', () => {
    const onAction = jest.fn();
    renderProvider();

    act(() => showAlert({ message: 'Moved', actionText: 'Undo', onAction }));
    expect(screen.getByText('Moved')).toBeTruthy();

    fireEvent.press(screen.getByText('Undo'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('closes with the X without running the action', () => {
    const onAction = jest.fn();
    renderProvider();

    act(() => showAlert({ message: 'Moved', actionText: 'Undo', onAction }));
    fireEvent.press(screen.getByTestId('floating-alert-close'));
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(onAction).not.toHaveBeenCalled();
    expect(screen.queryByText('Moved')).toBeNull();
  });

  it('replaces the previous alert so only the latest action stays undoable', () => {
    const first = jest.fn();
    const second = jest.fn();
    renderProvider();

    act(() => showAlert({ message: 'First', actionText: 'Undo', onAction: first }));
    act(() => showAlert({ message: 'Second', actionText: 'Undo', onAction: second }));

    expect(screen.queryByText('First')).toBeNull();
    fireEvent.press(screen.getByText('Undo'));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('honours a custom duration and restarts the timer on a new alert', () => {
    renderProvider();

    act(() => showAlert({ message: 'First', actionText: 'Undo', onAction: jest.fn(), duration: 6000 }));
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    act(() => showAlert({ message: 'Second', actionText: 'Undo', onAction: jest.fn(), duration: 6000 }));
    act(() => {
      jest.advanceTimersByTime(4000);
    });
    // 8s since the first alert, but only 4s since the second one
    expect(screen.getByText('Second')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(2500);
    });
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(screen.queryByText('Second')).toBeNull();
  });
});
