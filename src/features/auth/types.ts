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
