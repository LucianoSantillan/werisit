/**
 * Subscription feature — Types & Contracts
 *
 * Entitlement is decoupled from Household (which is currently 1:1 with a
 * user, but may become shared again — see the paused-feature TODO in
 * HouseholdContext.tsx). Keeping subscription per-user avoids that
 * ambiguity: "does this user have an active subscription" is always a
 * well-defined question regardless of what happens to household sharing.
 *
 * The users/{uid} Firestore doc is written only by Cloud Functions (via a
 * RevenueCat webhook using the Admin SDK, which bypasses security rules).
 * The client only ever reads it — see firestore.rules.
 */

export type SubscriptionStatus = 'free' | 'active' | 'expired' | 'grace_period';

export interface Subscription {
  status: SubscriptionStatus;
  productId: string | null;
  expiresAt: string | null; // ISO string
  platform: 'android' | 'ios' | null;
  updatedAt: string | null; // ISO string
  // null = no `balance` field on the doc yet (user never triggered an AI
  // action, so the server's lazy one-time grant hasn't run) — distinct
  // from a real 0 (granted, then spent).
  aiActionBalance: number | null;
}

export const FREE_SUBSCRIPTION: Subscription = {
  status: 'free',
  productId: null,
  expiresAt: null,
  platform: null,
  updatedAt: null,
  aiActionBalance: null,
};

export function isEntitled(subscription: Subscription): boolean {
  return subscription.status === 'active' || subscription.status === 'grace_period';
}

export interface SubscriptionState {
  subscription: Subscription;
  isLoading: boolean;
}
