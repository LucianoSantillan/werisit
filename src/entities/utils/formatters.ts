import i18n from '../../i18n';

/**
 * Format a date to a readable string, following the active app language
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString(i18n.language, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Capitalize the first letter of a string
 */
export function capitalize(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}
