import { Alert } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { UserSidebar } from '../UserSidebar';
import { useAuth } from '../../../features/auth';
import { useTierLimits } from '../../../features/subscription';

jest.mock('../../../features/auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../features/subscription', () => ({
  useTierLimits: jest.fn(),
}));

jest.mock('../../../i18n', () => ({
  getCurrentLanguage: jest.fn(() => 'en'),
  setAppLanguage: jest.fn(),
}));

describe('UserSidebar — usage counter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: { displayName: 'Jane Doe', email: 'jane@example.com' },
      signOut: jest.fn(),
    });
  });

  it('renders both usage lines with used/limit for the free tier', () => {
    (useTierLimits as jest.Mock).mockReturnValue({
      items: { count: 5, limit: 30, canCreate: true, canEdit: true },
      spaces: { count: 2, limit: 15, canCreate: true, canEdit: true },
    });

    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));

    expect(screen.getByText('Items: 5 / 30')).toBeTruthy();
    expect(screen.getByText('Spaces: 2 / 15')).toBeTruthy();
  });

  it('renders both usage lines with used/limit for the paid tier', () => {
    (useTierLimits as jest.Mock).mockReturnValue({
      items: { count: 120, limit: 300, canCreate: true, canEdit: true },
      spaces: { count: 20, limit: 50, canCreate: true, canEdit: true },
    });

    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));

    expect(screen.getByText('Items: 120 / 300')).toBeTruthy();
    expect(screen.getByText('Spaces: 20 / 50')).toBeTruthy();
  });

  it('renders ∞ for an unlimited items limit', () => {
    (useTierLimits as jest.Mock).mockReturnValue({
      items: { count: 5, limit: Infinity, canCreate: true, canEdit: true },
      spaces: { count: 2, limit: 15, canCreate: true, canEdit: true },
    });

    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));

    expect(screen.getByText('Items: 5 / ∞')).toBeTruthy();
  });

  it('opens an Alert with the usage help title and message on "?" press', () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (useTierLimits as jest.Mock).mockReturnValue({
      items: { count: 5, limit: 30, canCreate: true, canEdit: true },
      spaces: { count: 2, limit: 15, canCreate: true, canEdit: true },
    });

    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));
    fireEvent.press(screen.getByLabelText('About your usage'));

    expect(Alert.alert).toHaveBeenCalledWith('About your usage', expect.any(String));

    (Alert.alert as jest.Mock).mockRestore();
  });
});
