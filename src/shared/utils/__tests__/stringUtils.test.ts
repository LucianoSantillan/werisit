/**
 * Unit Tests: stringUtils
 *
 * Tests the accent-insensitive search functionality for Spanish language users.
 * This feature allows users to search without worrying about accent marks.
 */

import { normalizeAccents, accentInsensitiveIncludes } from '../stringUtils';

describe('stringUtils', () => {
  describe('normalizeAccents', () => {
    it('should remove Spanish vowel accents (á, é, í, ó, ú)', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('café')).toBe('cafe');
      expect(normalizeAccents('José')).toBe('Jose');
      expect(normalizeAccents('María')).toBe('Maria');
      expect(normalizeAccents('teléfono')).toBe('telefono');
      expect(normalizeAccents('música')).toBe('musica');
    });

    it('should remove ñ tilde', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('niño')).toBe('nino');
      expect(normalizeAccents('año')).toBe('ano');
      expect(normalizeAccents('mañana')).toBe('manana');
    });

    it('should remove ü diaeresis', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('vergüenza')).toBe('verguenza');
      expect(normalizeAccents('pingüino')).toBe('pinguino');
    });

    it('should handle strings with multiple accented characters', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('Café Pequeño')).toBe('Cafe Pequeno');
      expect(normalizeAccents('José María')).toBe('Jose Maria');
      expect(normalizeAccents('región específica')).toBe('region especifica');
    });

    it('should preserve strings without accents', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('cafe')).toBe('cafe');
      expect(normalizeAccents('Jose')).toBe('Jose');
      expect(normalizeAccents('nino')).toBe('nino');
    });

    it('should handle empty strings', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('')).toBe('');
    });

    it('should preserve case', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('CAFÉ')).toBe('CAFE');
      expect(normalizeAccents('José')).toBe('Jose');
      expect(normalizeAccents('niño')).toBe('nino');
    });

    it('should handle uppercase accented characters', () => {
      // Arrange & Act & Assert
      expect(normalizeAccents('JOSÉ')).toBe('JOSE');
      expect(normalizeAccents('NIÑO')).toBe('NINO');
      expect(normalizeAccents('MARÍA')).toBe('MARIA');
    });
  });

  describe('accentInsensitiveIncludes', () => {
    // Item Name Search - Acceptance Criteria
    describe('Item Name Search', () => {
      it('should find "café" when searching for "cafe"', () => {
        expect(accentInsensitiveIncludes('café', 'cafe')).toBe(true);
      });

      it('should find "cafe" when searching for "café"', () => {
        expect(accentInsensitiveIncludes('cafe', 'café')).toBe(true);
      });

      it('should find "niño" when searching for "nino"', () => {
        expect(accentInsensitiveIncludes('niño', 'nino')).toBe(true);
      });

      it('should match items with multiple accented characters (José matches Jose)', () => {
        expect(accentInsensitiveIncludes('José', 'Jose')).toBe(true);
        expect(accentInsensitiveIncludes('José', 'jose')).toBe(true);
      });

      it('should match items with multiple accented characters (Café Pequeño matches cafe pequeno)', () => {
        expect(accentInsensitiveIncludes('Café Pequeño', 'cafe pequeno')).toBe(true);
        expect(accentInsensitiveIncludes('Café Pequeño', 'cafe')).toBe(true);
        expect(accentInsensitiveIncludes('Café Pequeño', 'pequeno')).toBe(true);
      });
    });

    // Tag Name Search - Acceptance Criteria
    describe('Tag Name Search', () => {
      it('should find items tagged "José\'s Things" when searching for "Jose"', () => {
        expect(accentInsensitiveIncludes('José\'s Things', 'Jose')).toBe(true);
      });

      it('should find items tagged "Jose\'s Things" when searching for "José"', () => {
        expect(accentInsensitiveIncludes('Jose\'s Things', 'José')).toBe(true);
      });

      it('should find items tagged "Temporada de Invierno" when searching for "temporada"', () => {
        expect(accentInsensitiveIncludes('Temporada de Invierno', 'temporada')).toBe(true);
      });
    });

    // Space Name Search - Acceptance Criteria
    describe('Space Name Search', () => {
      it('should find "Dormitorio Principal" when searching for "dormitorio"', () => {
        expect(accentInsensitiveIncludes('Dormitorio Principal', 'dormitorio')).toBe(true);
      });

      it('should find "Sótano" when searching for "sotano"', () => {
        expect(accentInsensitiveIncludes('Sótano', 'sotano')).toBe(true);
      });

      it('should find "baño" when searching for "bano"', () => {
        expect(accentInsensitiveIncludes('baño', 'bano')).toBe(true);
      });

      it('should find "bano" when searching for "baño"', () => {
        expect(accentInsensitiveIncludes('bano', 'baño')).toBe(true);
      });

      it('should work with nested spaces (Edificio Principal → Dormitorio → Armario)', () => {
        expect(accentInsensitiveIncludes('Edificio Principal', 'edificio')).toBe(true);
        expect(accentInsensitiveIncludes('Dormitorio', 'dormitorio')).toBe(true);
        expect(accentInsensitiveIncludes('Armario', 'armario')).toBe(true);
      });
    });

    // All Common Spanish Accents - Acceptance Criteria
    describe('All Common Spanish Accents', () => {
      it('should match "a" with "á" in any context', () => {
        expect(accentInsensitiveIncludes('café', 'a')).toBe(true);
        expect(accentInsensitiveIncludes('María', 'a')).toBe(true);
        expect(accentInsensitiveIncludes('sofá', 'a')).toBe(true);
      });

      it('should match "e" with "é" in any context', () => {
        expect(accentInsensitiveIncludes('café', 'e')).toBe(true);
        expect(accentInsensitiveIncludes('José', 'e')).toBe(true);
        expect(accentInsensitiveIncludes('teléfono', 'e')).toBe(true);
      });

      it('should match "i" with "í" in any context', () => {
        expect(accentInsensitiveIncludes('María', 'i')).toBe(true);
        expect(accentInsensitiveIncludes('país', 'i')).toBe(true);
        expect(accentInsensitiveIncludes('jardín', 'i')).toBe(true);
      });

      it('should match "o" with "ó" in any context', () => {
        expect(accentInsensitiveIncludes('teléfono', 'o')).toBe(true);
        expect(accentInsensitiveIncludes('José', 'o')).toBe(true);
        expect(accentInsensitiveIncludes('región', 'o')).toBe(true);
      });

      it('should match "u" with "ú" or "ü" in any context', () => {
        expect(accentInsensitiveIncludes('música', 'u')).toBe(true);
        expect(accentInsensitiveIncludes('Perú', 'u')).toBe(true);
        expect(accentInsensitiveIncludes('vergüenza', 'u')).toBe(true);
        expect(accentInsensitiveIncludes('pingüino', 'u')).toBe(true);
      });

      it('should match "n" with "ñ" in any context', () => {
        expect(accentInsensitiveIncludes('niño', 'n')).toBe(true);
        expect(accentInsensitiveIncludes('mañana', 'n')).toBe(true);
        expect(accentInsensitiveIncludes('año', 'n')).toBe(true);
      });
    });

    // Edge Cases
    describe('Edge Cases', () => {
      it('should return false when no match exists', () => {
        expect(accentInsensitiveIncludes('café', 'xyz')).toBe(false);
        expect(accentInsensitiveIncludes('niño', 'abc')).toBe(false);
      });

      it('should handle partial matches correctly (searching "pa" finds "paño")', () => {
        expect(accentInsensitiveIncludes('paño', 'pa')).toBe(true);
        expect(accentInsensitiveIncludes('pano', 'pa')).toBe(true);
      });

      it('should handle empty search strings', () => {
        expect(accentInsensitiveIncludes('café', '')).toBe(false);
      });

      it('should handle whitespace-only search strings', () => {
        expect(accentInsensitiveIncludes('café', '   ')).toBe(false);
      });

      it('should handle empty haystack strings', () => {
        expect(accentInsensitiveIncludes('', 'cafe')).toBe(false);
      });

      it('should handle mixed case searches', () => {
        expect(accentInsensitiveIncludes('Café', 'cafe')).toBe(true);
        expect(accentInsensitiveIncludes('café', 'CAFE')).toBe(true);
        expect(accentInsensitiveIncludes('CAFÉ', 'cafe')).toBe(true);
      });

      it('should handle multiple spaces with similar names', () => {
        expect(accentInsensitiveIncludes('Sotano 1', 'sotano')).toBe(true);
        expect(accentInsensitiveIncludes('Sótano 2', 'sotano')).toBe(true);
      });

      it('should be case-insensitive', () => {
        expect(accentInsensitiveIncludes('JOSÉ', 'jose')).toBe(true);
        expect(accentInsensitiveIncludes('josé', 'JOSE')).toBe(true);
        expect(accentInsensitiveIncludes('JoSé', 'jOsE')).toBe(true);
      });

      it('should handle strings with numbers', () => {
        expect(accentInsensitiveIncludes('Café 123', 'cafe')).toBe(true);
        expect(accentInsensitiveIncludes('José 456', 'jose')).toBe(true);
        expect(accentInsensitiveIncludes('Habitación 7', 'habitacion')).toBe(true);
      });

      it('should handle special characters', () => {
        expect(accentInsensitiveIncludes('José\'s Café', 'jose')).toBe(true);
        expect(accentInsensitiveIncludes('Niño & Niña', 'nino')).toBe(true);
      });
    });

    // Word Order Independence
    describe('Word Order Independence', () => {
      it('should find items regardless of word order', () => {
        expect(accentInsensitiveIncludes('earphones red', 'red earphones')).toBe(true);
        expect(accentInsensitiveIncludes('red earphones', 'earphones red')).toBe(true);
      });

      it('should find items with Spanish words in any order', () => {
        expect(accentInsensitiveIncludes('auriculares rojos bluetooth', 'bluetooth rojos')).toBe(true);
        expect(accentInsensitiveIncludes('auriculares rojos bluetooth', 'rojos auriculares')).toBe(true);
      });

      it('should find items with accents regardless of word order', () => {
        expect(accentInsensitiveIncludes('Café Pequeño', 'pequeno cafe')).toBe(true);
        expect(accentInsensitiveIncludes('Sótano Principal', 'principal sotano')).toBe(true);
      });

      it('should require all words to match', () => {
        expect(accentInsensitiveIncludes('red earphones', 'red blue')).toBe(false);
        expect(accentInsensitiveIncludes('café', 'cafe pequeno')).toBe(false);
      });

      it('should handle single word searches', () => {
        expect(accentInsensitiveIncludes('red earphones', 'red')).toBe(true);
        expect(accentInsensitiveIncludes('red earphones', 'earphones')).toBe(true);
      });

      it('should handle multiple spaces between search words', () => {
        expect(accentInsensitiveIncludes('red earphones', 'red    earphones')).toBe(true);
      });
    });

    // Bidirectional matching
    describe('Bidirectional Matching', () => {
      it('should match in both directions (accented → unaccented and unaccented → accented)', () => {
        // Accented haystack, unaccented needle
        expect(accentInsensitiveIncludes('café', 'cafe')).toBe(true);

        // Unaccented haystack, accented needle
        expect(accentInsensitiveIncludes('cafe', 'café')).toBe(true);

        // Both accented (same)
        expect(accentInsensitiveIncludes('café', 'café')).toBe(true);

        // Both unaccented
        expect(accentInsensitiveIncludes('cafe', 'cafe')).toBe(true);
      });
    });
  });
});
