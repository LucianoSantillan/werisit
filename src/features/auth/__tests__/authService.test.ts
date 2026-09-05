import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from 'firebase/auth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { authService } from '../authService';
import { auth } from '../../../shared/lib/firebase';
import { log } from '../../../shared/lib/error-logging';
import { itemsStoreHelpers } from '../../../entities/item/itemsStore';
import { spacesStoreHelpers } from '../../../entities/space/spacesStore';

jest.mock('../../../shared/lib/firebase', () => ({ auth: { currentUser: null }, db: {}, storage: {} }));
jest.mock('firebase/auth', () => ({
  GoogleAuthProvider: { credential: jest.fn(() => ({ __credential: true })) },
  signInWithCredential: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));
// MANDATORY per-file override: the jest.setup.js global mock has no `statusCodes`.
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { hasPlayServices: jest.fn(), signIn: jest.fn(), signOut: jest.fn() },
  statusCodes: { SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED_SENTINEL' },
}));
jest.mock('../../../shared/lib/error-logging', () => ({ log: { error: jest.fn() } }));
jest.mock('../../../entities/item/itemsStore', () => ({
  itemsStoreHelpers: { clearAll: jest.fn() },
}));
jest.mock('../../../entities/space/spacesStore', () => ({
  spacesStoreHelpers: { clearAll: jest.fn() },
}));

describe('authService.signInWithGoogle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (GoogleSignin.hasPlayServices as jest.Mock).mockResolvedValue(true);
  });

  it('resolves with a mapped AuthUser on successful sign-in', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValue({ data: { idToken: 'id-token-1' } });
    (signInWithCredential as jest.Mock).mockResolvedValue({
      user: { uid: 'uid-1', email: 'user@example.com', displayName: 'Some User' },
    });

    const result = await authService.signInWithGoogle();

    expect(GoogleSignin.hasPlayServices).toHaveBeenCalled();
    expect(GoogleAuthProvider.credential).toHaveBeenCalledWith('id-token-1');
    expect(signInWithCredential).toHaveBeenCalledWith(auth, { __credential: true });
    expect(result).toEqual({ uid: 'uid-1', email: 'user@example.com', displayName: 'Some User' });
  });

  it('rethrows a SIGN_IN_CANCELLED error without logging it', async () => {
    const cancelError = { code: statusCodes.SIGN_IN_CANCELLED, message: 'cancelled' };
    (GoogleSignin.signIn as jest.Mock).mockRejectedValue(cancelError);

    await expect(authService.signInWithGoogle()).rejects.toBe(cancelError);
    expect(log.error).not.toHaveBeenCalled();
  });

  it('logs and throws a specific error when the ID token is missing', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValue({ data: {} });

    await expect(authService.signInWithGoogle()).rejects.toThrow(
      'Google Sign-In failed: no ID token returned'
    );
    expect(log.error).toHaveBeenCalled();
  });

  it('logs code and message for other sign-in failures and rethrows', async () => {
    const otherError = Object.assign(new Error('network down'), { code: 'NETWORK_ERROR' });
    (GoogleSignin.signIn as jest.Mock).mockRejectedValue(otherError);

    await expect(authService.signInWithGoogle()).rejects.toBe(otherError);
    expect(log.error).toHaveBeenCalledWith(
      otherError,
      'Google Sign-In failure',
      expect.objectContaining({
        extra: { code: 'NETWORK_ERROR', message: 'network down' },
      })
    );
  });
});

describe('authService.signOut', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('clears local stores before Google sign-out, then signs out of Firebase last', async () => {
    (GoogleSignin.signOut as jest.Mock).mockResolvedValue(undefined);
    (firebaseSignOut as jest.Mock).mockResolvedValue(undefined);

    await authService.signOut();

    const clearItemsOrder = (itemsStoreHelpers.clearAll as jest.Mock).mock.invocationCallOrder[0];
    const clearSpacesOrder = (spacesStoreHelpers.clearAll as jest.Mock).mock.invocationCallOrder[0];
    const googleSignOutOrder = (GoogleSignin.signOut as jest.Mock).mock.invocationCallOrder[0];
    const firebaseSignOutOrder = (firebaseSignOut as jest.Mock).mock.invocationCallOrder[0];

    expect(clearItemsOrder).toBeLessThan(googleSignOutOrder);
    expect(clearSpacesOrder).toBeLessThan(googleSignOutOrder);
    expect(googleSignOutOrder).toBeLessThan(firebaseSignOutOrder);
  });

  it('survives a rejected GoogleSignin.signOut and still signs out of Firebase', async () => {
    (GoogleSignin.signOut as jest.Mock).mockRejectedValue(new Error('google signout failed'));
    (firebaseSignOut as jest.Mock).mockResolvedValue(undefined);

    await expect(authService.signOut()).resolves.toBeUndefined();

    expect(itemsStoreHelpers.clearAll).toHaveBeenCalled();
    expect(spacesStoreHelpers.clearAll).toHaveBeenCalled();
    expect(firebaseSignOut).toHaveBeenCalledWith(auth);
  });
});

describe('authService.onAuthStateChanged', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('maps a Firebase user to an AuthUser', () => {
    const unsubscribe = jest.fn();
    (firebaseOnAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => {
      callback({ uid: 'uid-2', email: 'x@example.com', displayName: null });
      return unsubscribe;
    });

    const callback = jest.fn();
    const returned = authService.onAuthStateChanged(callback);

    expect(callback).toHaveBeenCalledWith({ uid: 'uid-2', email: 'x@example.com', displayName: undefined });
    expect(returned).toBe(unsubscribe);
  });

  it('maps a null Firebase user to null', () => {
    (firebaseOnAuthStateChanged as jest.Mock).mockImplementation((_auth, callback) => {
      callback(null);
      return jest.fn();
    });

    const callback = jest.fn();
    authService.onAuthStateChanged(callback);

    expect(callback).toHaveBeenCalledWith(null);
  });
});

describe('authService.getCurrentUser', () => {
  afterEach(() => {
    (auth as { currentUser: unknown }).currentUser = null;
  });

  it('returns the mapped current user when auth.currentUser is set', () => {
    (auth as { currentUser: unknown }).currentUser = {
      uid: 'uid-3',
      email: 'current@example.com',
      displayName: 'Current User',
    };

    expect(authService.getCurrentUser()).toEqual({
      uid: 'uid-3',
      email: 'current@example.com',
      displayName: 'Current User',
    });
  });

  it('returns null when auth.currentUser is null', () => {
    (auth as { currentUser: unknown }).currentUser = null;

    expect(authService.getCurrentUser()).toBeNull();
  });
});
