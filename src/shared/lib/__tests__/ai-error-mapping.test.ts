import { mapAIErrorReason } from '../ai-error-mapping';

/**
 * Mapper from `HttpsError.details.reason` to the feature-scoped i18n key
 * the caller should render. The mapper does NOT translate — it returns the
 * key, and the caller feeds it to `t(...)`. This test pins the mapping
 * contract from the design's error table (AI-ICAP-4) and the unknown-reason
 * fallback (decision d).
 *
 * If you add a new reason, add it here AND in the design + spec.
 */
describe('mapAIErrorReason', () => {
  it("returns the itemForm key for IMAGE_TOO_LARGE on the image surface", () => {
    expect(mapAIErrorReason('IMAGE_TOO_LARGE', 'image')).toBe('itemForm.aiHelperImageTooLarge');
  });

  it("returns the spacesItemsList key for ITEMS_TOO_LARGE on the search surface", () => {
    expect(mapAIErrorReason('ITEMS_TOO_LARGE', 'search')).toBe('spacesItemsList.aiSearchItemsTooLarge');
  });

  it("returns undefined for an unknown reason and warns under __DEV__", () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    // __DEV__ is true in jest-expo; the mapper guards the warn behind it.
    const result = mapAIErrorReason('FUTURE_REASON', 'image');
    expect(result).toBeUndefined();
    if (__DEV__) {
      expect(warnSpy).toHaveBeenCalledWith(
        '[aiErrorMapping] unknown reason',
        expect.objectContaining({ reason: 'FUTURE_REASON' })
      );
    }
    warnSpy.mockRestore();
  });
});
