import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { authService } from './authService';
import type { AuthUser, AuthState } from './types';

interface AuthContextType extends AuthState {
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    status: 'loading',
  });

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((user: AuthUser | null) => {
      setState({
        user,
        status: user ? 'authenticated' : 'unauthenticated',
      });
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    await authService.signInWithGoogle();
  };

  const signOut = async () => {
    await authService.signOut();
  };

  return (
    <AuthContext.Provider value={{ ...state, signInWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
