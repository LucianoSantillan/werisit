import React from 'react';
import { render, screen, waitFor } from '@testing-library/react-native';
import { DevBackendBanner } from '../DevBackendBanner';
import { getActiveFirestoreBackend } from '../../lib/firebase';
import en from '../../../i18n/locales/en.json';

jest.mock('../../lib/firebase', () => ({
  getActiveFirestoreBackend: jest.fn(),
}));

const mockGetActiveFirestoreBackend = getActiveFirestoreBackend as jest.Mock;

describe('DevBackendBanner', () => {
  const globalAny = global as unknown as { __DEV__: boolean };
  const originalDev = globalAny.__DEV__;
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    globalAny.__DEV__ = true;
  });

  afterEach(() => {
    globalAny.__DEV__ = originalDev;
    global.fetch = originalFetch;
  });

  it('renders the production-connection warning when connected to cloud', () => {
    mockGetActiveFirestoreBackend.mockReturnValue({ kind: 'cloud', databaseId: '(default)' });

    render(<DevBackendBanner />);

    expect(screen.getByText(en.devBackendBanner.production)).toBeTruthy();
  });

  it('renders nothing once the emulator reachability probe succeeds', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    mockGetActiveFirestoreBackend.mockReturnValue({
      kind: 'emulator',
      host: '10.0.2.2',
      firestorePort: 8089,
      storagePort: 9199,
    });

    render(<DevBackendBanner />);

    const unreachableMessage = en.devBackendBanner.emulatorUnreachable.replace('{{host}}', '10.0.2.2');
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        'http://10.0.2.2:8089/',
        expect.objectContaining({ signal: expect.anything() })
      );
    });
    expect(screen.queryByText(en.devBackendBanner.production)).toBeNull();
    expect(screen.queryByText(unreachableMessage)).toBeNull();
  });

  it('renders the emulator-unreachable warning with the host once the probe fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network error'));
    mockGetActiveFirestoreBackend.mockReturnValue({
      kind: 'emulator',
      host: '10.0.2.2',
      firestorePort: 8089,
      storagePort: 9199,
    });

    render(<DevBackendBanner />);

    const expectedMessage = en.devBackendBanner.emulatorUnreachable.replace('{{host}}', '10.0.2.2');
    await waitFor(() => {
      expect(screen.getByText(expectedMessage)).toBeTruthy();
    });
  });

  it('renders nothing in release builds regardless of the active backend', () => {
    globalAny.__DEV__ = false;
    mockGetActiveFirestoreBackend.mockReturnValue({ kind: 'cloud', databaseId: '(default)' });

    render(<DevBackendBanner />);

    expect(screen.queryByText(en.devBackendBanner.production)).toBeNull();
  });
});
