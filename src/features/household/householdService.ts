import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  onSnapshot,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db, auth } from '../../shared/lib/firebase';
import type { Household, HouseholdService } from './types';

const COLLECTION = 'households';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars (0/O, 1/I)
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function getCurrentUserId(): string {
  const user = auth.currentUser;
  if (!user) throw new Error('User must be authenticated');
  return user.uid;
}

export const householdService: HouseholdService = {
  async createHousehold(name: string): Promise<Household> {
    const userId = getCurrentUserId();
    const ref = doc(collection(db, COLLECTION));
    const household: Household = {
      id: ref.id,
      name,
      createdBy: userId,
      members: [userId],
      inviteCode: generateInviteCode(),
      createdAt: new Date().toISOString(),
    };
    await setDoc(ref, household);
    return household;
  },

  async joinHousehold(inviteCode: string): Promise<Household> {
    const userId = getCurrentUserId();
    const q = query(
      collection(db, COLLECTION),
      where('inviteCode', '==', inviteCode.toUpperCase().trim()),
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      throw new Error('No household found with that invite code');
    }

    const householdDoc = snapshot.docs[0];
    const household = householdDoc.data() as Household;

    if (household.members.includes(userId)) {
      return household;
    }

    await updateDoc(householdDoc.ref, {
      members: arrayUnion(userId),
    });

    return { ...household, members: [...household.members, userId] };
  },

  async leaveHousehold(householdId: string): Promise<void> {
    const userId = getCurrentUserId();
    const ref = doc(db, COLLECTION, householdId);
    await updateDoc(ref, {
      members: arrayRemove(userId),
    });
  },

  async getCurrentHousehold(userId: string): Promise<Household | null> {
    const q = query(
      collection(db, COLLECTION),
      where('members', 'array-contains', userId),
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) return null;
    return snapshot.docs[0].data() as Household;
  },

  async regenerateInviteCode(householdId: string): Promise<string> {
    const newCode = generateInviteCode();
    const ref = doc(db, COLLECTION, householdId);
    await updateDoc(ref, { inviteCode: newCode });
    return newCode;
  },

  onHouseholdChanged(
    householdId: string,
    callback: (household: Household | null) => void,
  ): () => void {
    const ref = doc(db, COLLECTION, householdId);
    return onSnapshot(ref, (snapshot) => {
      if (snapshot.exists()) {
        callback(snapshot.data() as Household);
      } else {
        callback(null);
      }
    });
  },
};
