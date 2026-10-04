import { render, screen, fireEvent } from '@testing-library/react-native';
import { BalanceIndicator } from '../BalanceIndicator';
import { useSubscription } from '../../../features/subscription';
import { useRouter } from 'expo-router';

jest.mock('../../../features/subscription', () => ({
  useSubscription: jest.fn(),
  displayAiActionBalance: (balance: number | null) => balance ?? 25,
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({ push: mockPush })),
}));

describe('BalanceIndicator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push: mockPush });
  });

  it('renders the balance count', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: 17 },
      isLoading: false,
    });

    render(<BalanceIndicator />);

    expect(screen.getByText('17 actions')).toBeTruthy();
  });

  it('renders zero rather than hiding the indicator', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: 0 },
      isLoading: false,
    });

    render(<BalanceIndicator />);

    expect(screen.getByText('0 actions')).toBeTruthy();
  });

  it('falls back to the display default when balance is null', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: null },
      isLoading: false,
    });

    render(<BalanceIndicator />);

    expect(screen.getByText('25 actions')).toBeTruthy();
  });

  it('shows a loading indicator and no count while loading', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: null },
      isLoading: true,
    });

    render(<BalanceIndicator />);

    expect(screen.queryByText(/actions/)).toBeNull();
  });

  it('navigates to /subscription on press by default', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: 10 },
      isLoading: false,
    });

    render(<BalanceIndicator />);
    fireEvent.press(screen.getByText('10 actions'));

    expect(mockPush).toHaveBeenCalledWith('/subscription');
  });

  it('calls the supplied onPress instead of navigating when provided', () => {
    (useSubscription as jest.Mock).mockReturnValue({
      subscription: { aiActionBalance: 10 },
      isLoading: false,
    });
    const onPress = jest.fn();

    render(<BalanceIndicator onPress={onPress} />);
    fireEvent.press(screen.getByText('10 actions'));

    expect(onPress).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
