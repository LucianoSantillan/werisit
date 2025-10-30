/**
 * Date formatting utilities for deletableDate field
 */

/**
 * Format date input as dd/mm/yy
 * Example: "311025" becomes "31/10/25"
 */
export function formatDateInput(text: string): string {
  // Remove all non-numeric characters
  const numbers = text.replace(/\D/g, '');

  // Format based on length
  if (numbers.length <= 2) {
    return numbers;
  } else if (numbers.length <= 4) {
    return `${numbers.slice(0, 2)}/${numbers.slice(2)}`;
  } else {
    return `${numbers.slice(0, 2)}/${numbers.slice(2, 4)}/${numbers.slice(4, 6)}`;
  }
}

/**
 * Parse dd/mm/yy format to Date object
 */
export function parseDateString(dateStr: string): Date | undefined {
  if (!dateStr || dateStr.length < 8) return undefined;

  const parts = dateStr.split('/');
  if (parts.length !== 3) return undefined;

  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed
  const year = 2000 + parseInt(parts[2], 10); // Assume 20xx

  const date = new Date(year, month, day);

  // Validate the date
  if (date.getDate() !== day || date.getMonth() !== month || date.getFullYear() !== year) {
    return undefined;
  }

  return date;
}

/**
 * Format Date object or ISO string to dd/mm/yy
 */
export function formatDateToString(date: Date | string | undefined): string {
  if (!date) return '';

  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return '';

  const day = dateObj.getDate().toString().padStart(2, '0');
  const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const year = dateObj.getFullYear().toString().slice(-2);

  return `${day}/${month}/${year}`;
}
