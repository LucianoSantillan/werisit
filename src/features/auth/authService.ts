import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from 'firebase/auth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { log } from '../../shared/lib/error-logging';
import { auth } from '../../shared/lib/firebase';
import { itemsStoreHelpers } from '../../entities/item/itemsStore';
import { spacesStoreHelpers } from '../../entities/space/spacesStore';
import type { AuthUser } from './types';

function toAuthUser(firebaseUser: { uid: string; email: string | null; displayName: string | null }): AuthUser {
  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email ?? '',
    displayName: firebaseUser.displayName ?? undefined,
  };
}

export const authService = {
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void {
    return firebaseOnAuthStateChanged(auth, (firebaseUser) => {
      callback(firebaseUser ? toAuthUser(firebaseUser) : null);
    });
  },

  async signInWithGoogle(): Promise<AuthUser> {
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (!response.data?.idToken) {
        const err = new Error('Google Sign-In failed: no ID token returned');
        log.error(err, 'Google Sign-In failed: no ID token returned');
        throw err;
      }

      const credential = GoogleAuthProvider.credential(response.data.idToken);
      const result = await signInWithCredential(auth, credential);
      return toAuthUser(result.user);
    } catch (error) {
      if ((error as { code?: string })?.code !== statusCodes.SIGN_IN_CANCELLED) {
        log.error(error, 'Google Sign-In failure', {
          extra: {
            code: (error as { code?: string })?.code,
            message: (error as Error)?.message,
          },
        });
      }
      throw error;
    }
  },

  async signOut(): Promise<void> {
    // Clear cached items/spaces first so the next account signed in on
    // this device can never see this account's data, even if sign-out
    // itself fails or the app is killed mid-flow.
    itemsStoreHelpers.clearAll();
    spacesStoreHelpers.clearAll();
    await GoogleSignin.signOut().catch(() => {});
    await firebaseSignOut(auth);
  },

  getCurrentUser(): AuthUser | null {
    const user = auth.currentUser;
    return user ? toAuthUser(user) : null;
  },
};
