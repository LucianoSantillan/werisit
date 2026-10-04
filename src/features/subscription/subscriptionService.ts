import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../../shared/lib/firebase';
import { FREE_SUBSCRIPTION, type Subscription } from './types';

const COLLECTION = 'users';

function toSubscription(data: Record<string, unknown> | undefined): Subscription {
  if (!data) return FREE_SUBSCRIPTION;
  return {
    status: (data.status as Subscription['status']) ?? 'free',
    productId: (data.productId as string) ?? null,
    expiresAt: (data.expiresAt as string) ?? null,
    platform: (data.platform as Subscription['platform']) ?? null,
    updatedAt: (data.updatedAt as string) ?? null,
    aiActionBalance: typeof data.balance === 'number' ? data.balance : null,
  };
}

export const subscriptionService = {
  async getSubscription(userId: string): Promise<Subscription> {
    const snap = await getDoc(doc(db, COLLECTION, userId));
    return snap.exists() ? toSubscription(snap.data()) : FREE_SUBSCRIPTION;
  },

  /** Subscribe to real-time updates on the user's subscription doc. */
  onSubscriptionChanged(
    userId: string,
    callback: (subscription: Subscription) => void
  ): () => void {
    return onSnapshot(
      doc(db, COLLECTION, userId),
      (snap) => callback(snap.exists() ? toSubscription(snap.data()) : FREE_SUBSCRIPTION),
      () => callback(FREE_SUBSCRIPTION)
    );
  },
};
