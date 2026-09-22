import Purchases, { PURCHASES_ERROR_CODE } from 'react-native-purchases';
import { ACTIONS_PACK_PACKAGE_ID, isAlreadyActiveError, isUserCancelledError, purchaseActionsPack } from '../purchases';

jest.mock('react-native-purchases', () => {
  const actual = jest.requireActual('react-native-purchases');
  return {
    __esModule: true,
    LOG_LEVEL: actual.LOG_LEVEL,
    PURCHASES_ERROR_CODE: actual.PURCHASES_ERROR_CODE,
    default: {
      getOfferings: jest.fn(),
      purchasePackage: jest.fn(),
      configure: jest.fn(),
      setLogLevel: jest.fn(),
      logIn: jest.fn(),
      logOut: jest.fn(),
      restorePurchases: jest.fn(),
    },
  };
});

describe('isAlreadyActiveError', () => {
  it('returns true when the SDK error code is PRODUCT_ALREADY_PURCHASED_ERROR', () => {
    expect(
      isAlreadyActiveError({ code: PURCHASES_ERROR_CODE.PRODUCT_ALREADY_PURCHASED_ERROR })
    ).toBe(true);
  });

  it('falls back to matching the error message when the code is missing', () => {
    expect(isAlreadyActiveError(new Error('This product is already active for this user'))).toBe(true);
  });

  it('returns false for an unrelated error', () => {
    expect(isAlreadyActiveError(new Error('Network request failed'))).toBe(false);
  });
});

describe('isUserCancelledError', () => {
  it('returns true when userCancelled is true', () => {
    expect(isUserCancelledError({ userCancelled: true })).toBe(true);
  });

  it('returns true when the SDK error code is PURCHASE_CANCELLED_ERROR', () => {
    expect(
      isUserCancelledError({ code: PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR })
    ).toBe(true);
  });

  it('returns false for an unrelated error', () => {
    expect(isUserCancelledError(new Error('Network request failed'))).toBe(false);
  });
});

describe('purchaseActionsPack', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('purchases the actions-pack package by identifier, not just the first package on the offering', async () => {
    const actionsPackage = { identifier: ACTIONS_PACK_PACKAGE_ID };
    const monthlyPackage = { identifier: '$rc_monthly' };
    (Purchases.getOfferings as jest.Mock).mockResolvedValue({
      current: { availablePackages: [monthlyPackage, actionsPackage] },
    });
    (Purchases.purchasePackage as jest.Mock).mockResolvedValue({ customerInfo: { entitlements: {} } });

    await purchaseActionsPack();

    expect(Purchases.purchasePackage).toHaveBeenCalledWith(actionsPackage);
  });

  it('throws when the pack is not present on the current offering', async () => {
    (Purchases.getOfferings as jest.Mock).mockResolvedValue({
      current: { availablePackages: [{ identifier: '$rc_monthly' }] },
    });

    await expect(purchaseActionsPack()).rejects.toThrow('AI actions pack not available.');
    expect(Purchases.purchasePackage).not.toHaveBeenCalled();
  });
});
