/**
 * Maps a `HttpsError.details.reason` (from `analyzeItemImage` /
 * `searchItemsAI`) to the feature-scoped i18n key the caller should render.
 * The mapper does NOT translate — it returns the key, and the caller feeds
 * it to `t(...)`. Unknown reasons fall back to `undefined` so the caller's
 * `error.message` → generic-i18n chain still runs.
 *
 * This is the single source of truth for the server reason → client i18n
 * contract. Keep this table in sync with `functions/src/index.ts` (cap
 * rejection throws) and the spec scenarios in `ai-actions/spec.md`.
 */

export type AIErrorSurface = 'image' | 'search';

export function mapAIErrorReason(
  reason: string | undefined,
  // `surface` is currently unused in the body — every reason maps to one
  // key regardless of surface — but the parameter stays in the signature so
  // callers can be explicit about which surface they're rendering and so
  // future reasons that need different keys per surface have a place to
  // branch.
  _surface: AIErrorSurface
): string | undefined {
  if (!reason) return undefined;

  switch (reason) {
    case 'IMAGE_TOO_LARGE':
      return 'itemForm.aiHelperImageTooLarge';
    case 'EXTRA_INFO_TOO_LONG':
      return 'itemForm.aiHelperExtraInfoTooLong';
    case 'QUERY_TOO_LONG':
      return 'spacesItemsList.aiSearchQueryTooLong';
    case 'TOO_MANY_ITEMS':
      return 'spacesItemsList.aiSearchTooManyItems';
    case 'ITEMS_TOO_LARGE':
      return 'spacesItemsList.aiSearchItemsTooLarge';
    default:
      if (__DEV__) {
        console.warn('[aiErrorMapping] unknown reason', { reason });
      }
      return undefined;
  }
}
