# Google Play Subscription — Investigation Progress

Branch: `IT-51-google-play-should-enable-subscription`

## What we accomplished

### Session 1 — root-cause investigation

1. **Mapped the subscription flow.** No standalone "Subscribe" button exists anywhere in the app UI. `app/subscription.tsx` is only reachable via `router.push('/subscription')`, and that call only exists in one place: the "Upgrade" button on the AI-search paywall alert (`src/pages/spaces-items-list/SpacesItemsListPage.tsx`).
2. **Traced entitlement end-to-end.** `isEntitled` (client, `SubscriptionContext.tsx`) and `requireEntitled` (server, `functions/src/index.ts`) both independently read `users/{uid}.status` in Firestore, defaulting to `free`/blocked when no doc exists.
3. **Read live Firestore data.** Only 2 documents existed in `users`, both `status: "active"` with a shape that doesn't match real webhook writes — stale/seeded dev test data, not representative of a fresh account.
4. **Found via Sentry**: production build was missing `REVENUECAT_API_KEY_ANDROID` at runtime, so `Purchases.configure()` silently no-op'd and every `Purchases.logIn()` threw `UninitializedPurchasesError`.
5. **Root cause of the missing key**: this project builds Android locally from `.env` (no EAS secrets), and the local `.env` had no `REVENUECAT_API_KEY_ANDROID` line at all.
6. **Found a real, unguarded bug via live device testing with added diagnostic logs**: `app/item-form.tsx` (the actual live Expo Router screen for creating/editing items — a separate, duplicate implementation from the unused `src/shared/hooks/useItemForm.ts`/`src/widgets/item-form-modal/ItemFormModal.tsx`, which are dead code) has **no client-side subscription gate at all** on its AI helper (`handleAIHelper`) or on the 30-item free-tier cap in `saveItem`. The only protection is the server-side `requireEntitled` Cloud Function check, which works but surfaces as a generic error instead of a proper paywall prompt. **Not yet fixed.**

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

## Current state

- ✅ RevenueCat SDK is properly configured and initializing on-device (Android public SDK key valid, service account credentials valid).
- ✅ Restore Purchases confirmed to behave correctly (no-op without a real purchase).
- ❌ **RevenueCat has no Products, Entitlements, or Offerings configured for the new Play Store app yet.** Every attempt to fetch offerings fails with:
  ```
  PurchasesError(code=ConfigurationError, ... there are no Play Store products registered
  in the RevenueCat dashboard for your offerings ...)
  ```
  This blocks any real purchase flow from working, since the app has nothing to display/sell.
- ❌ **Still unfixed**: `app/item-form.tsx`'s AI helper and 30-item free-tier cap have no client-side subscription gate (server-side `requireEntitled` is the only protection, and it surfaces a generic error rather than a paywall). This was the originally-reported bug and is still open.
- The 2 stale/seeded Firestore `users` docs (both `status: "active"`, non-webhook shape) still exist and should not be relied on for testing — use a real test account's actual `uid` instead.

## Next steps — path to a testable end-to-end subscription

1. **Configure RevenueCat Product Catalog for the new Play Store app**:
   - Add a **Product** matching the real Play Console subscription ID (`items_manager_premium_monthly`, i.e. `ANDROID_PREMIUM_SUBSCRIPTION_ID` in `.env`).
   - Create an **Entitlement** (e.g. `premium`) and attach that product to it.
   - Create an **Offering** and add the product as a package inside it.
   - This directly unblocks the `ConfigurationError` seen in logs and is required before any purchase or restore-with-real-data can work.
2. **Confirm the subscription exists and is active/testable in Play Console** for `items_manager_premium_monthly` (Monetize → Products → Subscriptions) — it must be in an active state and the tester's Google account must be added as a **license tester** (Play Console → Setup → License testing) to allow test purchases without being charged.
3. **Run a real purchase test** using the user's testing account on the physical device build already running RevenueCat correctly: open `/subscription`, attempt to purchase, and confirm:
   - The purchase succeeds via Play's test-purchase flow.
   - The `revenueCatWebhook` Cloud Function receives the event and writes a correctly-shaped `users/{uid}` doc (`status`, `productId`, `platform`, `updatedAt`, `expiresAt` — matching the real webhook shape, unlike the 2 stale seeded docs).
   - The client (`SubscriptionContext`) reflects `entitled: true` afterward, and AI features/high item limits unlock.
4. **Fix the still-open client-side gating bug** in `app/item-form.tsx` (add `isEntitled` check to `handleAIHelper`, add `FREE_TIER_ITEM_LIMIT` check to `saveItem`), so the free-tier restrictions are enforced client-side with a proper paywall prompt, not just a generic server error.
5. Decide whether to delete the now-fully-dead `src/shared/hooks/useItemForm.ts` and `src/widgets/item-form-modal/ItemFormModal.tsx` (confirmed zero consumers), since they duplicate `app/item-form.tsx`'s logic incorrectly and are a standing source of this kind of bug.
6. Decide what to do with the 2 stale seeded Firestore `users` docs (reset to `free` or delete) so they don't mask free-tier gating in future manual testing.
