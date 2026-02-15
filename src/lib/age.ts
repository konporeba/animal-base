// src/lib/age.ts

/**
 * Calculate age from birth date and format in Polish
 * @param birthDate - The estimated birth date of the animal
 * @returns Formatted age string in Polish (e.g., "3 miesiące", "2 lata")
 */
export function calculateAge(birthDate: Date | string | null | undefined): string {
  if (!birthDate) {
    return 'Wiek nieznany';
  }

  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
  const now = new Date();

  // Calculate difference in months
  const yearsDiff = now.getFullYear() - birth.getFullYear();
  const monthsDiff = now.getMonth() - birth.getMonth();
  const totalMonths = yearsDiff * 12 + monthsDiff;

  if (totalMonths < 0) {
    return 'Wiek nieznany';
  }

  // Less than 1 year - show in months
  if (totalMonths < 12) {
    return formatMonths(totalMonths);
  }

  // 1 year or more - show in years
  const years = Math.floor(totalMonths / 12);
  return formatYears(years);
}

/**
 * Format months in Polish with correct grammar
 */
function formatMonths(months: number): string {
  if (months === 0) {
    return 'mniej niż miesiąc';
  }
  if (months === 1) {
    return '1 miesiąc';
  }
  if (months >= 2 && months <= 4) {
    return `${months} miesiące`;
  }
  return `${months} miesięcy`;
}

/**
 * Format years in Polish with correct grammar
 */
function formatYears(years: number): string {
  if (years === 1) {
    return '1 rok';
  }
  if (years >= 2 && years <= 4) {
    return `${years} lata`;
  }
  return `${years} lat`;
}

/**
 * Convert month input (YYYY-MM) to Date object (first day of the month)
 * @param monthString - String in format "YYYY-MM" (e.g., "2024-03")
 * @returns Date object set to the 1st of that month
 */
export function monthInputToDate(monthString: string): Date {
  const [year, month] = monthString.split('-').map(Number);
  return new Date(year, month - 1, 1); // month is 0-indexed in Date constructor
}

/**
 * Convert Date to month input format (YYYY-MM)
 * @param date - Date object
 * @returns String in format "YYYY-MM"
 */
export function dateToMonthInput(date: Date | string | null | undefined): string {
  if (!date) {
    return '';
  }

  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Parse Polish age text and convert to estimated birth date
 * Used for migrating old text-based age data
 * @param ageText - Age in Polish (e.g., "2 lata", "6 miesięcy", "1 rok")
 * @returns Date object or null if parsing fails
 */
export function parsePolishAge(ageText: string): Date | null {
  if (!ageText || typeof ageText !== 'string') {
    return null;
  }

  const text = ageText.toLowerCase().trim();
  const now = new Date();

  // Match patterns for months
  const monthPatterns = [
    /(\d+)\s*miesi[ąęa]c[ya]?/,
    /(\d+)\s*mies\.?/,
    /(\d+)\s*m\.?$/,
  ];

  for (const pattern of monthPatterns) {
    const match = text.match(pattern);
    if (match) {
      const months = parseInt(match[1], 10);
      if (!isNaN(months) && months >= 0 && months < 240) { // Sanity check: < 20 years
        const birthDate = new Date(now);
        birthDate.setMonth(birthDate.getMonth() - months);
        birthDate.setDate(1); // Set to first day of month
        return birthDate;
      }
    }
  }

  // Match patterns for years
  const yearPatterns = [
    /(\d+)\s*lat?a?/,
    /(\d+)\s*rok[óu]?/,
    /(\d+)\s*r\.?$/,
  ];

  for (const pattern of yearPatterns) {
    const match = text.match(pattern);
    if (match) {
      const years = parseInt(match[1], 10);
      if (!isNaN(years) && years >= 0 && years < 30) { // Sanity check
        const birthDate = new Date(now);
        birthDate.setFullYear(birthDate.getFullYear() - years);
        birthDate.setDate(1); // Set to first day of month
        return birthDate;
      }
    }
  }

  return null;
}
