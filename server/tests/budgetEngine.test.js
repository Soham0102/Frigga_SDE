import { describe, expect, it } from 'vitest';
import { assessPurchase, estimateDailyRate, evaluateBudget, findDonors } from '../src/services/budgetEngine.js';

const variable = {
  limit: 30_000,
  spent: 10_000,
  pending: 0,
  spendType: 'variable',
  daysElapsed: 10,
  daysTotal: 30,
};

describe('estimateDailyRate', () => {
  it('uses the pace of this month when there is no history', () => {
    const rate = estimateDailyRate({ spent: 10_000, daysElapsed: 10, daysTotal: 30, historicalDailyRate: null });
    expect(rate).toBe(1000);
  });

  it('trusts history early and the current month late', () => {
    const base = { daysTotal: 30, historicalDailyRate: 100 };
    const early = estimateDailyRate({ ...base, spent: 3000, daysElapsed: 3 });
    const late = estimateDailyRate({ ...base, spent: 27_000, daysElapsed: 27 });
    expect(early).toBeCloseTo(190); // 10% of 1000 + 90% of 100
    expect(late).toBeCloseTo(910); // 90% of 1000 + 10% of 100
  });

  it('falls back to history, then zero, before the month starts', () => {
    const future = { spent: 0, daysElapsed: 0, daysTotal: 30 };
    expect(estimateDailyRate({ ...future, historicalDailyRate: 250 })).toBe(250);
    expect(estimateDailyRate({ ...future, historicalDailyRate: null })).toBe(0);
  });
});

describe('evaluateBudget', () => {
  it('is on track when the projection lands exactly on the limit', () => {
    expect(evaluateBudget(variable)).toMatchObject({ projected: 30_000, status: 'on-track', runsOutOnDay: null });
  });

  it('flags a budget that will not last and names the day it runs out', () => {
    const result = evaluateBudget({ ...variable, limit: 15_000 });
    expect(result).toMatchObject({ status: 'at-risk', remaining: 5000, runsOutOnDay: 15 });
  });

  it('counts pending expenses as committed money', () => {
    const result = evaluateBudget({ ...variable, pending: 25_000 });
    expect(result).toMatchObject({ status: 'over', remaining: -5000, safePerDay: 0 });
  });

  it('does not extrapolate a fixed bill', () => {
    const rent = { ...variable, spendType: 'fixed', limit: 15_000, spent: 15_000, daysElapsed: 1 };
    expect(evaluateBudget(rent)).toMatchObject({ projected: 15_000, status: 'on-track' });
  });

  it('keeps an unpaid fixed bill reserved until the month is over', () => {
    const unpaid = { ...variable, spendType: 'fixed', spent: 0 };
    expect(evaluateBudget(unpaid).projected).toBe(30_000);
    expect(evaluateBudget({ ...unpaid, daysElapsed: 30 }).projected).toBe(0);
  });

  it('spreads the remaining money over the days left, including today', () => {
    expect(evaluateBudget({ ...variable, daysElapsed: 21 }).safePerDay).toBe(2000);
    expect(evaluateBudget({ ...variable, spent: 0, daysElapsed: 0 }).safePerDay).toBe(1000);
  });

  it('handles a limit of zero', () => {
    expect(evaluateBudget({ ...variable, limit: 0, spent: 0 }).status).toBe('on-track');
    expect(evaluateBudget({ ...variable, limit: 0 }).status).toBe('over');
  });
});

describe('assessPurchase', () => {
  const relaxed = { ...variable, limit: 40_000 }; // projected 30,000

  it.each([
    [10_000, 'yes', 0],
    [15_000, 'tight', 5000],
    [35_000, 'no', 25_000],
  ])('amount %i gives "%s"', (amount, verdict, shortfall) => {
    expect(assessPurchase(relaxed, amount)).toMatchObject({ verdict, shortfall });
  });

  it('does not let a one-off purchase raise the daily rate', () => {
    const { before, after } = assessPurchase(relaxed, 5000);
    expect(after.dailyRate).toBe(before.dailyRate);
    expect(after.projected - before.projected).toBe(5000);
  });
});

describe('findDonors', () => {
  const item = (id, spendType, limit, projected) => ({ category: { id, spendType }, limit, projected });

  it('offers only variable categories with enough projected slack, largest first', () => {
    const items = [
      item('target', 'variable', 100, 900),
      item('rent', 'fixed', 900, 100),
      item('small', 'variable', 100, 60),
      item('medium', 'variable', 300, 200),
      item('large', 'variable', 900, 100),
    ];
    expect(findDonors(items, 'target', 50).map((donor) => donor.category.id)).toEqual(['large', 'medium']);
  });
});
