import { PURCHASES_ERROR_CODE } from 'react-native-purchases';
import { isAlreadyActiveError, isUserCancelledError } from '../purchases';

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
