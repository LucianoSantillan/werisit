Plan Summary: Shared Items & Spaces with Firebase
What you get
Both you and your partner (or anyone you invite) can add, edit, and delete items and spaces from your own phones, in real-time.

What needs to be built
1. Firebase Setup

Create a Firebase project (free Spark plan)
Add Firestore (NoSQL database) for items & spaces
Add Firebase Auth for user accounts
2. Auth Screens

Sign up / Log in screen (email+password, or Google sign-in)
This is required — Firebase security rules need to know who is making requests
3. Household/Group System

A "household" is a group of users who share the same items & spaces
You create a household → get an invite code → partner joins with that code
Firestore security rules: only household members can read/write that household's data
4. Database Structure (Firestore)


households/{householdId}
  members: [userId1, userId2]

households/{householdId}/items/{itemId}
  → same fields as your current StoredItem

households/{householdId}/spaces/{spaceId}
  → same fields as your current StoredSpace
5. Sync Layer

Replace AsyncStorage persistence with Firestore reads/writes
Firestore has built-in real-time listeners — partner's changes appear instantly
Legend State can stay as your in-memory state manager
Offline support: Firestore caches locally and syncs when back online (built-in)
6. Image Storage

Firebase Storage for item/space images (5GB free)
Upload images, store download URLs in Firestore documents
7. Migration

First launch after update: read existing AsyncStorage data → push to Firestore
One-time migration, then AsyncStorage is no longer the source of truth
What stays the same
Your domain models (Item, Space)
Your UI components
Legend State for local reactivity
Navigation, AI features, notifications
Cost
$0 — Firebase free tier gives you 1GB Firestore, 5GB Storage, 50K daily reads, 20K daily writes. A two-person household inventory app won't come close.

Main risks
Vendor lock-in: Your data lives in Google's cloud. Mitigated by the fact that your data model is simple and exportable
Auth UX: Users now need to sign up/log in, which adds friction to what was a zero-auth app
Want me to create a detailed implementation plan for this?