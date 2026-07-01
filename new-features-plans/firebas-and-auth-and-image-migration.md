Chunk 1: ImageRef migration (local only, no Firebase)
Goal: Change images from string → ImageRef everywhere, with backward-compatible migration.

Update the 6 broken files (widgets, hooks, persistence service) to use .localUri
Add the migrateItemImages / migrateSpaceImage functions to store load
Result: App works exactly as before, but data format is ready for Firebase. No new dependencies.
Chunk 2: Auth (Firebase Auth only, no Firestore)
Goal: Users can sign up / log in. That's it.

Install Firebase SDK
Implement AuthService
Add login screen + gate in _layout.tsx
Result: App requires login, but everything else still uses AsyncStorage locally.
Chunk 3: Household system
Goal: Create/join a household. No data sync yet.

Implement HouseholdService
Add household create/join screen
Result: Users belong to a household, but items/spaces are still local-only.
Chunk 4: Firestore sync
Goal: Items & spaces sync in real-time between household members.

Implement FirestoreSyncService
Wire up stores with dual persistence (AsyncStorage + Firestore)
Add security rules
Result: Core feature works. Images are still local file URIs (partner won't see them yet).
Chunk 5: Image sync (Firebase Storage)
Goal: Images are uploaded and shared between devices.

Implement FirebaseImageStorageService
Upload images on create/edit, download on remote sync
Result: Full feature complete.