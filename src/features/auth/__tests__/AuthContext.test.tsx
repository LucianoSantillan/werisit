import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '../AuthContext';
import { authService } from '../authService';
import type { AuthUser } from '../types';

jest.mock('../authService', () => ({
  authService: {
    onAuthStateChanged: jest.fn(),
    signInWithGoogle: jest.fn(),
    signOut: jest.fn(),
  },
}));

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('starts with loading status and no user', () => {
    (authService.onAuthStateChanged as jest.Mock).mockImplementation(() => jest.fn());

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.status).toBe('loading');
    expect(result.current.user).toBeNull();
  });

  it('becomes authenticated with the mapped user on a sign-in event', async () => {
    let capturedCallback: (user: AuthUser | null) => void = () => {};
    (authService.onAuthStateChanged as jest.Mock).mockImplementation((callback) => {
      capturedCallback = callback;
      return jest.fn();
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    const user: AuthUser = { uid: 'uid-1', email: 'a@example.com', displayName: 'A' };

    act(() => {
      capturedCallback(user);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('authenticated');
    });
    expect(result.current.user).toEqual(user);
  });

  it('becomes unauthenticated with a null user on a sign-out event', async () => {
    let capturedCallback: (user: AuthUser | null) => void = () => {};
    (authService.onAuthStateChanged as jest.Mock).mockImplementation((callback) => {
      capturedCallback = callback;
      return jest.fn();
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      capturedCallback(null);
    });

    await waitFor(() => {
      expect(result.current.status).toBe('unauthenticated');
    });
    expect(result.current.user).toBeNull();
  });

  it('unsubscribes from onAuthStateChanged on unmount', () => {
    const unsubscribe = jest.fn();
    (authService.onAuthStateChanged as jest.Mock).mockImplementation(() => unsubscribe);

    const { unmount } = renderHook(() => useAuth(), { wrapper });
    unmount();

    expect(unsubscribe).toHaveBeenCalled();
  });

  it('throws when useAuth is called outside an AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider'
    );
  });
});
