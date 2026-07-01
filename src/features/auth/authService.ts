import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
  onAuthStateChanged as firebaseOnAuthStateChanged,
} from 'firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { log } from '../../shared/lib/error-logging';
import { auth } from '../../shared/lib/firebase';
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
      log.error(error, 'Google Sign-In failure', {
        extra: {
          code: (error as { code?: string })?.code,
          message: (error as Error)?.message,
        },
      });
      throw error;
    }
  },

  async signOut(): Promise<void> {
    await GoogleSignin.signOut().catch(() => {});
    await firebaseSignOut(auth);
  },

  getCurrentUser(): AuthUser | null {
    const user = auth.currentUser;
    return user ? toAuthUser(user) : null;
  },
};
