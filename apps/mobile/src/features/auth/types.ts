/**
 * Auth feature — Types & Contracts
 * Skeleton only. No implementation.
 */

// ─── Models ────────────────────────────────────────────────────

export interface AuthUser {
  uid: string;
  email: string;
  displayName?: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
}

// ─── Service contract ──────────────────────────────────────────

export interface AuthService {
  /** Subscribe to auth state changes. Returns unsubscribe function. */
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void;

  signUpWithEmail(email: string, password: string): Promise<AuthUser>;
  signInWithEmail(email: string, password: string): Promise<AuthUser>;
  signInWithGoogle(): Promise<AuthUser>;
  signOut(): Promise<void>;

  /** Returns the currently signed-in user, or null. */
  getCurrentUser(): AuthUser | null;
}
