import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { log } from '../../shared/lib/error-logging';
import { getActiveFirestoreBackendLabel } from '../../shared/lib/firebase';
import { householdService } from './householdService';
import { useAuth } from '../auth';
import type { Household, HouseholdState } from './types';

interface HouseholdContextType extends HouseholdState {
  createHousehold: (name: string) => Promise<void>;
  joinHousehold: (inviteCode: string) => Promise<void>;
  leaveHousehold: () => Promise<void>;
  regenerateInviteCode: () => Promise<string>;
}

const HouseholdContext = createContext<HouseholdContextType | undefined>(undefined);

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const { user, status: authStatus } = useAuth();
  const [state, setState] = useState<HouseholdState>({
    household: null,
    status: 'loading',
  });

  // Fetch household on mount / when user changes
  useEffect(() => {
    if (authStatus !== 'authenticated' || !user) {
      setState({ household: null, status: authStatus === 'loading' ? 'loading' : 'none' });
      return;
    }

    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const household = await householdService.getCurrentHousehold(user.uid);
        if (household) {
          setState({ household, status: 'active' });
          // Subscribe to real-time updates
          unsubscribe = householdService.onHouseholdChanged(household.id, (updated) => {
            if (updated) {
              setState({ household: updated, status: 'active' });
            } else {
              setState({ household: null, status: 'none' });
            }
          });
        } else {
          // TODO: household feature is paused for prod release — auto-create a default
          // so new users skip the household screen. Remove this when the feature is built out.
          // Keep status as 'loading' during creation so AppGate doesn't redirect to /household.
          setState({ household: null, status: 'loading' });
          const defaultName = `household${Math.floor(Math.random() * 9000) + 1000}`;
          const created = await householdService.createHousehold(defaultName);
          setState({ household: created, status: 'active' });
        }
      } catch (error) {
        log.error(error, 'Failed to fetch household', {
          extra: { firestoreBackend: getActiveFirestoreBackendLabel() },
        });
        setState({ household: null, status: 'none' });
      }
    })();

    return () => unsubscribe?.();
  }, [user, authStatus]);

  const createHousehold = useCallback(async (name: string) => {
    const household = await householdService.createHousehold(name);
    setState({ household, status: 'active' });
  }, []);

  const joinHousehold = useCallback(async (inviteCode: string) => {
    const household = await householdService.joinHousehold(inviteCode);
    setState({ household, status: 'active' });
  }, []);

  const leaveHousehold = useCallback(async () => {
    if (!state.household) return;
    await householdService.leaveHousehold(state.household.id);
    setState({ household: null, status: 'none' });
  }, [state.household]);

  const regenerateInviteCode = useCallback(async () => {
    if (!state.household) throw new Error('No active household');
    return householdService.regenerateInviteCode(state.household.id);
  }, [state.household]);

  return (
    <HouseholdContext.Provider
      value={{ ...state, createHousehold, joinHousehold, leaveHousehold, regenerateInviteCode }}
    >
      {children}
    </HouseholdContext.Provider>
  );
}

export function useHousehold() {
  const context = useContext(HouseholdContext);
  if (context === undefined) {
    throw new Error('useHousehold must be used within a HouseholdProvider');
  }
  return context;
}
