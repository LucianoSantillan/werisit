import { render, screen, fireEvent } from '@testing-library/react-native';
import { UserSidebar } from '../UserSidebar';
import { useAuth } from '../../../features/auth';

jest.mock('../../../features/auth', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../../../i18n', () => ({
  getCurrentLanguage: jest.fn(() => 'en'),
  setAppLanguage: jest.fn(),
}));

describe('UserSidebar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAuth as jest.Mock).mockReturnValue({
      user: { displayName: 'Jane Doe', email: 'jane@example.com' },
      signOut: jest.fn(),
    });
  });

  it('shows the user identity and language options when opened', () => {
    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));

    expect(screen.getByText('Jane Doe')).toBeTruthy();
    expect(screen.getByText('jane@example.com')).toBeTruthy();
    expect(screen.getByText('Language')).toBeTruthy();
  });

  it('renders no usage counter or usage help button', () => {
    render(<UserSidebar />);
    fireEvent.press(screen.getByText('JD'));

    expect(screen.queryByText('Usage')).toBeNull();
    expect(screen.queryByText(/^Items:/)).toBeNull();
    expect(screen.queryByText(/^Spaces:/)).toBeNull();
    expect(screen.queryByLabelText('About your usage')).toBeNull();
  });
});
