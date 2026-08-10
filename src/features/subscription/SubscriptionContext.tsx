import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { subscriptionService } from './subscriptionService';
import { configurePurchases, loginPurchases, logoutPurchases } from './purchases';
import { useAuth } from '../auth';
import { log } from '../../shared/lib/error-logging';
import { FREE_SUBSCRIPTION, isEntitled, type Subscription, type SubscriptionState } from './types';

interface SubscriptionContextType extends SubscriptionState {
  isEntitled: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user, status: authStatus } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    subscription: FREE_SUBSCRIPTION,
    isLoading: true,
  });

  useEffect(() => {
    configurePurchases();
  }, []);

  useEffect(() => {
    if (authStatus !== 'authenticated' || !user) {
      setState({ subscription: FREE_SUBSCRIPTION, isLoading: authStatus === 'loading' });
      logoutPurchases().catch((error) => log.error(error, '[Subscription] logoutPurchases failed'));
      return;
    }

    setState((prev) => ({ ...prev, isLoading: true }));
    loginPurchases(user.uid).catch((error) => log.error(error, '[Subscription] loginPurchases failed'));

    const unsubscribe = subscriptionService.onSubscriptionChanged(user.uid, (subscription: Subscription) => {
      if (__DEV__) {
        console.log('[Subscription] resolved', {
          uid: user.uid,
          status: subscription.status,
          entitled: isEntitled(subscription),
        });
      }
      setState({ subscription, isLoading: false });
    });

    return unsubscribe;
  }, [user, authStatus]);

  return (
    <SubscriptionContext.Provider value={{ ...state, isEntitled: isEntitled(state.subscription) }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
}
