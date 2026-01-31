/**
 * Normalizes a string by removing accent marks (diacritics).
 * This enables accent-insensitive searching for Spanish and other languages.
 *
 * @param str - The string to normalize
 * @returns The normalized string without accent marks
 *
 * @example
 * normalizeAccents('café') // returns 'cafe'
 * normalizeAccents('José') // returns 'Jose'
 * normalizeAccents('niño') // returns 'nino'
 */
export function normalizeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Performs an accent-insensitive case-insensitive string comparison.
 * Returns true if the haystack contains the needle, ignoring accents and case.
 *
 * @param haystack - The string to search in
 * @param needle - The string to search for
 * @returns True if haystack contains needle (accent and case insensitive)
 *
 * @example
 * accentInsensitiveIncludes('Café Pequeño', 'cafe') // returns true
 * accentInsensitiveIncludes('José', 'jose') // returns true
 * accentInsensitiveIncludes('niño', 'nino') // returns true
 */
export function accentInsensitiveIncludes(haystack: string, needle: string): boolean {
  const normalizedHaystack = normalizeAccents(haystack.toLowerCase());
  const normalizedNeedle = normalizeAccents(needle.toLowerCase());

  // Split needle into words and check all exist in haystack (order independent)
  const needleWords = normalizedNeedle.split(/\s+/).filter(w => w.length > 0);

  // If no words, return false (empty search)
  if (needleWords.length === 0) return false;

  // All words must be found in haystack (order independent)
  return needleWords.every(word => normalizedHaystack.includes(word));
}
