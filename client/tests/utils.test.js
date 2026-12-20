import { describe, expect, it } from 'vitest';
import { toQueryString } from '../src/api/client.js';
import { describeItem } from '../src/components/budget/describeItem.js';
import { addMonths, today } from '../src/utils/dates.js';
import { formatMoney, parseAmount, toAmountInput } from '../src/utils/money.js';

describe('parseAmount', () => {
  it.each([
    ['250', 25_000],
    ['1,250.5', 125_050],
    ['1,00,000', 10_000_000],
    ['0.07', 7],
    ['1.15', 115], // 1.15 * 100 would be 114.99999999999999
  ])('reads %s as %i', (text, expected) => {
    expect(parseAmount(text)).toBe(expected);
  });

  it.each(['', 'abc', '-5', '1.234', '1.', '1e5'])('rejects "%s"', (text) => {
    expect(parseAmount(text)).toBeNull();
  });

  it('survives a round trip through an input field', () => {
    for (const amount of [5, 100, 125_050, 99_999]) expect(parseAmount(toAmountInput(amount))).toBe(amount);
  });
});

describe('formatting', () => {
  it('uses the grouping of the currency', () => {
    expect(formatMoney(12_345_678, 'INR', { decimals: 2 })).toBe('₹1,23,456.78');
    expect(formatMoney(12_345_678, 'USD')).toBe('$123,457');
  });

  it('uses the local day, not the UTC day', () => {
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
    expect(addMonths('2026-12', 1)).toBe('2027-01');
  });

  it('leaves empty filters out of the query string', () => {
    expect(toQueryString({ type: '', page: 1, search: 'a b' })).toBe('?page=1&search=a+b');
    expect(toQueryString({})).toBe('');
  });
});

describe('describeItem', () => {
  const money = (amount) => `#${amount}`;
  const context = { month: '2026-05', isCurrentMonth: true, money };
  const variable = { category: { spendType: 'variable' } };

  it('explains each budget state', () => {
    expect(describeItem({ ...variable, status: 'over', remaining: -50 }, context)).toBe('#50 over the limit');
    expect(describeItem({ ...variable, status: 'at-risk', runsOutOnDay: 21 }, context)).toBe('Runs out around 21 May');
    expect(describeItem({ ...variable, status: 'on-track', safePerDay: 9 }, context)).toBe('#9 a day is safe');
  });
});
