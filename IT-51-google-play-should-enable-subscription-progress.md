# Google Play Subscription — Investigation Progress

Branch: `IT-51-google-play-should-enable-subscription`

## What we accomplished

### Session 1 — root-cause investigation

1. **Mapped the subscription flow.** No standalone "Subscribe" button exists anywhere in the app UI. `app/subscription.tsx` is only reachable via `router.push('/subscription')`, and that call only exists in one place: the "Upgrade" button on the AI-search paywall alert (`src/pages/spaces-items-list/SpacesItemsListPage.tsx`).
2. **Traced entitlement end-to-end.** `isEntitled` (client, `SubscriptionContext.tsx`) and `requireEntitled` (server, `functions/src/index.ts`) both independently read `users/{uid}.status` in Firestore, defaulting to `free`/blocked when no doc exists.
3. **Read live Firestore data.** Only 2 documents existed in `users`, both `status: "active"` with a shape that doesn't match real webhook writes — stale/seeded dev test data, not representative of a fresh account.
4. **Found via Sentry**: production build was missing `REVENUECAT_API_KEY_ANDROID` at runtime, so `Purchases.configure()` silently no-op'd and every `Purchases.logIn()` threw `UninitializedPurchasesError`.
5. **Root cause of the missing key**: this project builds Android locally from `.env` (no EAS secrets), and the local `.env` had no `REVENUECAT_API_KEY_ANDROID` line at all.
6. **Found a real, unguarded bug via live device testing with added diagnostic logs**: `app/item-form.tsx` (the actual live Expo Router screen for creating/editing items — a separate, duplicate implementation from the unused `src/shared/hooks/useItemForm.ts`/`src/widgets/item-form-modal/ItemFormModal.tsx`, which were dead code) had **no client-side subscription gate at all** on its AI helper (`handleAIHelper`) or on the 30-item free-tier cap in `saveItem`. The only protection was the server-side `requireEntitled` Cloud Function check, which works but surfaces a generic error instead of a proper paywall prompt.

### Session 2 — fixing the RevenueCat configuration end-to-end

7. **Discovered the actual RevenueCat project ("wereisit") had no Android/Google Play app configured at all** — only the default Test Store SDK key existed. This is *why* no `goog_...` key could ever be found: it never existed.
8. **Created the Google Play app in RevenueCat** (package `com.werisit.app`), which required, in order:
   - Creating a Google Cloud service account and enabling the Google Play Android Developer API.
   - Inviting that service account in Play Console → **Users and permissions** with "View app information (read-only)", "View financial data, orders, and cancellation survey responses", and "Manage orders and subscriptions".
   - Generating a JSON key for the service account and uploading it to RevenueCat's "Service Account Credentials JSON" field.
   - RevenueCat validated the credentials successfully ("Credentials need attention" cleared after the permissions were granted correctly).
9. **Retrieved the real `goog_...` public SDK key** from RevenueCat → API keys, and added it to `.env` as `REVENUECAT_API_KEY_ANDROID`.
10. **Rebuilt and ran on a physical Pixel 7a device** (`npm run android:debug:physical`), after clearing a stale Metro cache and a stuck process still holding port 8082 from an earlier run. Confirmed via live logs:
    - `[RevenueCat] Purchases configured with response verification: DISABLED` — SDK now initializes correctly, no more "Missing REVENUECAT_API_KEY_ANDROID" / "no singleton instance" errors.
    - Clicking **Restore Purchases** behaved correctly: `Purchase history is empty` → `No purchases found to restore` — it does **not** fabricate an entitlement when there's no real prior purchase, only re-syncs a genuine one if it exists.
11. **Simplified `scripts/android-debug-prebuild-build-install.js`** by removing its final `install` step (per user request) — it now only runs prebuild + build; installing onto a device is handled separately by `android:debug:physical`/`android:debug:install`.

### Session 3 — client-side gating fix, dead code, stale data, tooling

12. **Hardened `scripts/android-debug-physical.js`**: added a `killPort()` step that force-kills whatever process holds Metro's port (8082) before launching, since Expo's non-interactive mode can't prompt "use port 8083 instead?" and would silently skip starting the dev server, leaving the app trying to reach a bundler that was never started.
13. **Fixed the 30-item free-tier cap gap in `app/item-form.tsx`**: the AI-helper `isEntitled` gate (lines ~76–86) was already in place from a prior session. Added a client-side check at the top of `saveItem` — for new items only (`!isEditMode`), if `!isEntitled` and the active (non-deleted) item count via `itemsStoreHelpers.getAllItems().filter(item => !item.deletedAt).length` is `>= 30`, shows the same "Subscription required" → Upgrade paywall alert and aborts the save. No server-side enforcement of this cap exists anywhere (only the two AI endpoints in `functions/src/index.ts` are guarded by `requireEntitled`) — this is a deliberate client-trust-only check per user decision.
14. **Confirmed dead code already removed**: `src/shared/hooks/useItemForm.ts` and `src/widgets/item-form-modal/ItemFormModal.tsx` (flagged in session 1 as unused duplicates of `app/item-form.tsx`) no longer exist in the repo — already deleted in an earlier cleanup, nothing left to do here.
15. **Added a reusable Firebase token script**: `.claude/skills/firebase-rest-access/firebase-token.js` extracts the firebase-tools CLI's own OAuth `access_token` from `~/.config/configstore/firebase-tools.json` (with expiry check), replacing the inline `node -e "..."` one-liner that was in `SKILL.md`. Usage: `TOKEN=$(node .claude/skills/firebase-rest-access/firebase-token.js)`. `SKILL.md` updated to reference it.
16. **Discovered project `items-d4904` has two Firestore databases**: `(default)` and `debug`. Confirmed (per user) that **all app builds — debug and release — point at `(default)`**; `debug` is not used by the app. Documented this in `CLAUDE.md` under a new "Firestore database" section so future sessions don't waste time checking the wrong database.
17. **Attempted to delete the 2 stale seeded `users` docs** (`K9fbwkVjPuZW94K1gb5ZN9E65A13`, `Q4QPbIqGIcVzpaAhafOARaNgcAY2`) via Firestore REST API — **hit an unresolved inconsistency**: `documents:runQuery` and the plain list-documents endpoint both return zero docs for `users` in `(default)`, but a direct `GET .../documents/users/{uid}` on either uid returns `404 NOT_FOUND` — while the Firebase console (screenshot-confirmed, same project `items-d4904`, same `(default)` database) clearly shows both documents still present, one with an `aiUsage` subcollection. Root cause not yet identified (possibly a `x-goog-user-project`/quota-project header issue, regional read consistency, or something else about how the firebase-tools OAuth token is scoped for direct googleapis.com calls vs. what the console's internal API uses). **Did not delete via REST given the unreliable read results** — deferred to manual deletion in the console instead, to avoid acting on a possibly-wrong resource state.

### Session 4 — RevenueCat product catalog + real package-name blocker

18. **Found a real product ID mismatch**: `.env`'s `ANDROID_PREMIUM_SUBSCRIPTION_ID` was `items_manager_premium_monthly`, but the actual Play Console subscription (under app `com.werisit.app` / package "werisit_prod" project) is `werisit_prod`. This is why RevenueCat's "Import Products" from Play Console found nothing — the configured ID never existed there. **Fixed**: `.env` now has `ANDROID_PREMIUM_SUBSCRIPTION_ID=werisit_prod` (confirmed with user, decided to standardize on the existing Play Console value rather than try to rename it — Play Console product/subscription IDs are immutable once created).
19. **Play Console (`werisit_prod` subscription) was missing a base plan** — only benefits had been filled in (1 of 4 setup steps). Walked the user through Play Console UI (browser navigation to `play.google.com` is blocked in this environment — user drove Play Console manually, Claude gave exact field values) to:
    - Add base plan ID `monthly`, type **Renovación automática** (auto-renewing).
    - Set price **€4.99** (EUR, not USD — Play Console base price currency is locked to the developer account's home country/currency, which is Spain/EUR), applied to all regions (auto-converted per country).
    - Activate the base plan.
20. **RevenueCat product catalog configured end-to-end** (via Chrome browser automation, project "wereisit", app "wereisit (Play Store)"):
    - Re-ran "Import Products" → found and imported `werisit_prod:monthly` (status: Active, Published).
    - Attached it to the existing entitlement **"wereisit Pro"** (already had 3 Test Store products attached from earlier dev work — confirmed via `functions/src/index.ts` that the webhook doesn't filter by entitlement identifier, only by event type/`product_id`, so attaching to this entitlement is sufficient, no code changes needed).
    - Added `werisit_prod:monthly` to the **Monthly** package (`$rc_monthly`) inside the **"default"** offering, alongside the existing Test Store product — each package holds one product per platform slot.
21. **Rebuilt and reinstalled on the physical Pixel 7a** (`npm run android:debug:physical`) to pick up the new `.env` value. Restore Purchases re-tested and still behaves correctly (empty history → no-op, no fabricated entitlement).
22. **New blocker found — real device/config issue, not a dashboard config gap**: `Purchases.getOfferings()` still throws `ConfigurationError` ("None of the products registered in the RevenueCat dashboard could be fetched from the Play Store"). Root cause identified from logs: the debug build runs as package **`com.werisit.app.debug`** (visible in log paths like `/data/user/0/com.werisit.app.debug/files/...`), but the Play Console subscription `werisit_prod` is registered under the **release** package `com.werisit.app`. Google Play Billing only resolves products for the exact matching package name — a `.debug`-suffixed build can never see `werisit_prod`, regardless of how RevenueCat or Play Console are configured. This is an unavoidable structural blocker for testing via the local debug build.
23. **Asked user to choose a path forward, not yet answered**:
    - **Option A**: Build a signed release APK/AAB, upload to Play Console **Internal Testing** track, install via the Play Store on-device using the tester account — real end-to-end flow, matches production, but slower first-time setup (signing config, upload, track propagation delay).
    - **Option B**: Temporarily remove the `.debug` applicationIdSuffix from the local build so its package matches `com.werisit.app`, sideload directly — faster iteration, but Play Billing may still require the app to be published (even to internal testing) under that package name for purchases to resolve, so this may not actually avoid the store step.

## Current state

- ✅ RevenueCat SDK is properly configured and initializing on-device (Android public SDK key valid, service account credentials valid).
- ✅ Restore Purchases confirmed to behave correctly on every rebuild (no-op without a real purchase) — re-verified in session 4 after the `.env` product ID fix.
- ✅ Client-side subscription gating is complete in `app/item-form.tsx`: both the AI helper and the 30-item free-tier cap show a proper "Upgrade" paywall alert instead of relying solely on the server-side generic error.
- ✅ Dead duplicate item-form code (`useItemForm.ts`, `ItemFormModal.tsx`) already gone from the repo.
- ✅ `android:debug:physical` self-heals a stuck Metro port instead of silently failing to start the dev server.
- ✅ `.env` `ANDROID_PREMIUM_SUBSCRIPTION_ID` now correctly set to `werisit_prod` (was pointing at a subscription ID that never existed in Play Console).
- ✅ Play Console: `werisit_prod` subscription has an active base plan (`monthly`, €4.99, all regions).
- ✅ RevenueCat product catalog fully wired: product `werisit_prod:monthly` imported, attached to entitlement "wereisit Pro", added to the Monthly package in the "default" offering.
- ❌ **Cannot complete a real purchase/offerings test from the current local debug build** — package name mismatch (`com.werisit.app.debug` vs. registered `com.werisit.app`) means Play Billing will always return `ConfigurationError` / `PRODUCT_NOT_FOUND` for `werisit_prod` no matter what, until tested from a build under the exact release package name (see session 4, point 23 — awaiting user's choice of Option A or B).
- ✅ **The 2 stale/seeded Firestore `users` docs deleted** (`K9fbwkVjPuZW94K1gb5ZN9E65A13`, `Q4QPbIqGIcVzpaAhafOARaNgcAY2`) — confirmed by user, done manually via Firebase console.

## Next steps — path to a testable end-to-end subscription

1. **Immediate blocker — get user's decision on test-build approach** (session 4, point 23): release build via Internal Testing track (Option A, recommended for realism) vs. temporarily dropping the debug applicationIdSuffix (Option B, faster but may not fully avoid the store-publish requirement). Do not proceed with a build until this is answered.
2. **If Option A**: set up/verify release signing config, build a signed AAB, upload to Play Console → Internal Testing, add the tester's Google account to that track's tester list (separate from — but related to — the already-configured License Testing), wait for Play to propagate (can take a few minutes to hours), install via the Play Store link on the test device.
   **If Option B**: temporarily edit the Android build config to drop the `.debug` applicationIdSuffix, rebuild locally, sideload, and see whether `getOfferings()` still errors — if it does, this confirms Play Billing needs the store-publish step regardless of package name matching, and Option A becomes mandatory.
3. **Run a real purchase test** using the user's already-configured license-tester account: open `/subscription`, attempt to purchase `werisit_prod:monthly`, and confirm:
   - The purchase succeeds via Play's test-purchase flow (no real charge, since the account is a license tester).
   - The `revenueCatWebhook` Cloud Function (`functions/src/index.ts`) receives the event and writes a correctly-shaped `users/{uid}` doc (`status`, `productId`, `platform`, `updatedAt`, `expiresAt`).
   - The client (`SubscriptionContext`) reflects `entitled: true` afterward, and AI features/high item limits unlock.
4. ~~Delete stale seeded Firestore `users` docs~~ — done.
5. Re-test client-side gating end-to-end on-device now that both the AI-helper and 30-item-cap checks are in place: create items past the 30 mark on a non-entitled test account and confirm the paywall alert fires instead of a raw server error.
