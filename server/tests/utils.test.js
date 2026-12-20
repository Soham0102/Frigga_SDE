import { describe, expect, it } from 'vitest';
import { percentChange } from '../src/services/analyticsService.js';
import { toCsv } from '../src/utils/csv.js';
import { addMonths, daysInMonth, elapsedDays, isValidDay, listMonths } from '../src/utils/dates.js';

describe('dates', () => {
  it('rejects days that do not exist', () => {
    expect(isValidDay('2028-02-29')).toBe(true);
    expect(isValidDay('2026-02-29')).toBe(false);
    expect(isValidDay('2026-13-01')).toBe(false);
    expect(isValidDay('1/2/2026')).toBe(false);
  });

  it('moves across year boundaries', () => {
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(listMonths('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(daysInMonth('2028-02')).toBe(29);
  });

  it('counts elapsed days for past, current and future months', () => {
    expect(elapsedDays('2026-04', '2026-05-12')).toBe(30);
    expect(elapsedDays('2026-05', '2026-05-12')).toBe(12);
    expect(elapsedDays('2026-06', '2026-05-12')).toBe(0);
  });
});

describe('toCsv', () => {
  it('quotes separators and neutralises spreadsheet formulas', () => {
    const csv = toCsv(['a', 'b'], [['Tea, "masala"', '=1+1'], ['-5', -5]]);
    expect(csv).toBe('a,b\r\n"Tea, ""masala""",\'=1+1\r\n\'-5,-5');
  });
});

describe('percentChange', () => {
  it('has no value without a previous amount', () => {
    expect(percentChange(500, 0)).toBeNull();
    expect(percentChange(110, 100)).toBe(10);
    expect(percentChange(1, 3)).toBe(-66.7);
  });
});
