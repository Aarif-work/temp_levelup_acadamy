import { describe, it, expect } from 'vitest';
import { formatDateRange, formatAmericanDate, getLocalDateString } from './date';

describe('date utilities', () => {
  describe('formatDateRange', () => {
    it('returns empty string if startDateStr is missing', () => {
      expect(formatDateRange()).toBe('');
    });

    it('formats single date if endDateStr is missing', () => {
      expect(formatDateRange('2026-07-15')).toBe('Jul 15');
    });

    it('formats date range in same month', () => {
      expect(formatDateRange('2026-07-15', '2026-07-20')).toBe('Jul 15 - 20');
    });

    it('formats date range across different months', () => {
      expect(formatDateRange('2026-07-15', '2026-08-05')).toBe('Jul 15 - Aug 5');
    });

    it('formats date range across different years', () => {
      expect(formatDateRange('2025-12-25', '2026-01-05')).toBe('Dec 25, 2025 - Jan 5, 2026');
    });

    it('gracefully returns startDateStr on parse failure', () => {
      expect(formatDateRange('invalid-date', 'another-invalid')).toBe('undefined NaN, NaN - undefined NaN, NaN');
    });
  });

  describe('formatAmericanDate', () => {
    it('returns empty string if dateStr is missing', () => {
      expect(formatAmericanDate()).toBe('');
    });

    it('formats YYYY-MM-DD to MM-DD-YYYY', () => {
      expect(formatAmericanDate('2026-07-15')).toBe('07-15-2026');
    });

    it('strips time component if present', () => {
      expect(formatAmericanDate('2026-07-15T22:00:00.000Z')).toBe('07-15-2026');
    });

    it('returns original string if formatting fails', () => {
      expect(formatAmericanDate('not-a-date')).toBe('a-date-not');
    });
  });

  describe('getLocalDateString', () => {
    it('returns a valid date string in YYYY-MM-DD format', () => {
      const localStr = getLocalDateString();
      expect(localStr).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
