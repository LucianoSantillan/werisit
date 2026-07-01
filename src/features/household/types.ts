/**
 * Household feature — Types & Contracts
 * Skeleton only. No implementation.
 */

// ─── Models ────────────────────────────────────────────────────

/**
 * A Household is a shared group that ties users together so they
 * can all see and manage the same items & spaces.
 *
 * Think of it as "my home" — you create one, invite your partner
 * (or roommates) with a code, and everyone in the household shares
 * a single pool of items and spaces in Firestore.
 *
 * Why it exists: Firestore data is scoped under
 *   households/{householdId}/items/...
 *   households/{householdId}/spaces/...
 * so we need a "household" to know whose data to read/write.
 */
export interface Household {
  id: string;
  name: string;
  createdBy: string; // userId
  members: string[]; // userIds
  inviteCode: string;
  createdAt: string;
}

export type HouseholdStatus =
  | 'loading'       // checking if user belongs to a household
  | 'none'          // user has no household → show create/join screen
  | 'active';       // user belongs to a household → normal app flow

export interface HouseholdState {
  household: Household | null;
  status: HouseholdStatus;
}

// ─── Service contract ──────────────────────────────────────────

export interface HouseholdService {
  /** Create a new household. Current user becomes the owner/first member. */
  createHousehold(name: string): Promise<Household>;

  /** Join an existing household using an invite code. */
  joinHousehold(inviteCode: string): Promise<Household>;

  /** Leave the current household. */
  leaveHousehold(householdId: string): Promise<void>;

  /** Fetch the household the current user belongs to (or null). */
  getCurrentHousehold(userId: string): Promise<Household | null>;

  /** Generate a fresh invite code for an existing household. */
  regenerateInviteCode(householdId: string): Promise<string>;

  /** Subscribe to real-time updates on the household document. */
  onHouseholdChanged(
    householdId: string,
    callback: (household: Household | null) => void,
  ): () => void;
}
