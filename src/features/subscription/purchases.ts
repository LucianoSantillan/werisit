import Purchases, {
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesOffering,
} from 'react-native-purchases';
import { REVENUECAT_API_KEY_ANDROID, ANDROID_PREMIUM_SUBSCRIPTION_ID } from '@env';
import { log } from '../../shared/lib/error-logging';

export const PREMIUM_ENTITLEMENT_ID = 'premium';

/**
 * RevenueCat package lookup_key for the one-time 100-AI-actions consumable
 * pack, on the same "default" offering as the premium subscription.
 */
export const ACTIONS_PACK_PACKAGE_ID = '$rc_custom_actions_100';

let configured = false;

/** Configures the RevenueCat SDK. Call once, after Firebase Auth is ready. */
export function configurePurchases(): void {
  if (configured) return;
  if (!REVENUECAT_API_KEY_ANDROID) {
    log.error(new Error('Missing REVENUECAT_API_KEY_ANDROID'), '[Purchases] Not configured');
    return;
  }

  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  }

  Purchases.configure({ apiKey: REVENUECAT_API_KEY_ANDROID });
  configured = true;
}

/**
 * Links the RevenueCat anonymous user to our Firebase uid so purchases are
 * attributed to the right account. Call on sign-in.
 */
export async function loginPurchases(uid: string): Promise<CustomerInfo> {
  const { customerInfo } = await Purchases.logIn(uid);
  return customerInfo;
}

/** Resets RevenueCat back to an anonymous user. Call on sign-out. */
export async function logoutPurchases(): Promise<void> {
  await Purchases.logOut();
}

export async function getPremiumOffering(): Promise<PurchasesOffering | null> {
  const offerings = await Purchases.getOfferings();
  return offerings.current ?? null;
}

export async function purchasePremium(): Promise<CustomerInfo> {
  const offering = await getPremiumOffering();
  const targetPackage = offering?.availablePackages.find(
    (pkg) => pkg.product.identifier === ANDROID_PREMIUM_SUBSCRIPTION_ID
  ) ?? offering?.availablePackages[0];

  if (!targetPackage) {
    throw new Error('No subscription package available.');
  }

  const { customerInfo } = await Purchases.purchasePackage(targetPackage);
  return customerInfo;
}

export async function purchaseActionsPack(): Promise<CustomerInfo> {
  const offering = await getPremiumOffering();
  const targetPackage = offering?.availablePackages.find(
    (pkg) => pkg.identifier === ACTIONS_PACK_PACKAGE_ID
  );

  if (!targetPackage) {
    throw new Error('AI actions pack not available.');
  }

  const { customerInfo } = await Purchases.purchasePackage(targetPackage);
  return customerInfo;
}

export async function restorePurchases(): Promise<CustomerInfo> {
  return Purchases.restorePurchases();
}

/**
 * True when a purchase failed because the entitlement is already active on
 * RevenueCat's side (e.g. our webhook missed the original event). Checks the
 * SDK error code first, falling back to message matching in case the code
 * isn't populated by the installed SDK version.
 */
export function isAlreadyActiveError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (code === PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR) {
      return true;
    }
  }

  const message = error instanceof Error ? error.message : String(error);
  return /already\s*(active|purchased|subscribed)/i.test(message);
}

/** True when the user dismissed the purchase/restore flow rather than a real failure. */
export function isUserCancelledError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'userCancelled' in error) {
    return Boolean((error as { userCancelled?: boolean }).userCancelled);
  }
  if (error && typeof error === 'object' && 'code' in error) {
    return (error as { code?: unknown }).code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
  }
  return false;
}
