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

export type HighlightType = 'none' | 'partial' | 'full';

export interface TextSegment {
  text: string;
  highlightType: HighlightType;
}

/**
 * Analyzes text against a search query and returns segments with highlight info.
 * - Full match (green): word exactly matches a search word
 * - Partial match (yellow): search word appears as substring within the word
 */
export function getHighlightedSegments(
  text: string,
  searchQuery: string
): TextSegment[] {
  if (!searchQuery || !searchQuery.trim()) {
    return [{ text, highlightType: 'none' }];
  }

  const normalizedQuery = normalizeAccents(searchQuery.toLowerCase());
  const searchWords = normalizedQuery.split(/\s+/).filter(w => w.length > 0);

  if (searchWords.length === 0) {
    return [{ text, highlightType: 'none' }];
  }

  const segments: TextSegment[] = [];
  const tokens = text.match(/(\S+|\s+)/g) || [];

  for (const token of tokens) {
    if (/^\s+$/.test(token)) {
      segments.push({ text: token, highlightType: 'none' });
      continue;
    }

    const normalizedToken = normalizeAccents(token.toLowerCase());
    const isFullMatch = searchWords.some(word => normalizedToken === word);

    if (isFullMatch) {
      segments.push({ text: token, highlightType: 'full' });
    } else {
      // Find substring matches and highlight those portions
      const tokenSegments = highlightSubstringMatches(token, normalizedToken, searchWords);
      segments.push(...tokenSegments);
    }
  }

  return consolidateSegments(segments);
}

function highlightSubstringMatches(
  originalToken: string,
  normalizedToken: string,
  searchWords: string[]
): TextSegment[] {
  // Track which character positions should be highlighted
  const highlighted = new Array(originalToken.length).fill(false);

  for (const searchWord of searchWords) {
    let startIndex = 0;
    while (true) {
      const matchIndex = normalizedToken.indexOf(searchWord, startIndex);
      if (matchIndex === -1) break;

      // Mark these positions as highlighted
      for (let i = matchIndex; i < matchIndex + searchWord.length; i++) {
        highlighted[i] = true;
      }
      startIndex = matchIndex + 1;
    }
  }

  // Build segments based on highlighted positions
  const segments: TextSegment[] = [];
  for (let i = 0; i < originalToken.length; i++) {
    segments.push({
      text: originalToken[i],
      highlightType: highlighted[i] ? 'partial' : 'none',
    });
  }

  return segments;
}

function consolidateSegments(segments: TextSegment[]): TextSegment[] {
  if (segments.length === 0) return segments;

  const result: TextSegment[] = [];
  let current = { ...segments[0] };

  for (let i = 1; i < segments.length; i++) {
    if (segments[i].highlightType === current.highlightType) {
      current.text += segments[i].text;
    } else {
      result.push(current);
      current = { ...segments[i] };
    }
  }
  result.push(current);

  return result;
}
