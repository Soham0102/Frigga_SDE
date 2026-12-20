/**
 * The budget engine answers one question per category: "will this budget last the month?"
 *
 * These are pure functions: no database, no clock. Everything they need is passed in, so
 * every rule can be unit tested. All money values are integers in minor units.
 */

/**
 * Expected spending per day.
 *
 * One big shop on the 2nd would make "spent so far / days so far" look alarming, so early
 * in the month we lean on the user's recent average and shift towards this month's own
 * pace as it progresses. On day 3 of 30 this month counts for 10%, on day 27 for 90%.
 */
export function estimateDailyRate({ spent, daysElapsed, daysTotal, historicalDailyRate }) {
  if (daysElapsed === 0) return historicalDailyRate ?? 0;
  const currentRate = spent / daysElapsed;
  if (historicalDailyRate === null) return currentRate;
  const weight = daysElapsed / daysTotal;
  return weight * currentRate + (1 - weight) * historicalDailyRate;
}

/**
 * @param {object} input
 * @param {number} input.limit       budget for the month
 * @param {number} input.spent       completed expenses
 * @param {number} input.pending     expenses that are known but not paid yet
 * @param {'variable'|'fixed'} input.spendType
 * @param {number} input.daysElapsed days of the month that have passed, today included
 * @param {number} input.daysTotal   days in the month
 * @param {number|null} input.historicalDailyRate  average of recent months, null if unknown
 */
export function evaluateBudget({
  limit,
  spent,
  pending,
  spendType,
  daysElapsed,
  daysTotal,
  historicalDailyRate = null,
}) {
  const committed = spent + pending;
  const remaining = limit - committed;
  const daysLeft = daysTotal - daysElapsed;
  const isFixed = spendType === 'fixed';

  const dailyRate = isFixed
    ? 0
    : estimateDailyRate({ spent, daysElapsed, daysTotal, historicalDailyRate });

  // A fixed bill is assumed to arrive in full, so its whole limit stays reserved until
  // the month is over. Variable spending continues at the estimated daily rate.
  const reservedForBills = isFixed && daysLeft > 0 ? Math.max(remaining, 0) : 0;
  const projected = Math.round(committed + reservedForBills + dailyRate * daysLeft);

  let status = 'on-track';
  if (committed > limit) status = 'over';
  else if (projected > limit) status = 'at-risk';

  return {
    limit,
    spent,
    pending,
    remaining,
    projected,
    status,
    dailyRate: Math.round(dailyRate),
    // Today still counts as a day you can spend on.
    safePerDay: isFixed ? 0 : Math.max(0, Math.floor(remaining / Math.min(daysLeft + 1, daysTotal))),
    // Day of the month on which the money is gone at the current pace.
    runsOutOnDay: status === 'at-risk' ? daysElapsed + Math.ceil(remaining / dailyRate) : null,
  };
}

/**
 * Finds categories that can give up `shortfall` without getting into trouble themselves.
 * Slack is what is expected to be left at the end of the month, not what is left today.
 * Fixed bills are never touched.
 */
export function findDonors(items, targetCategoryId, shortfall) {
  return items
    .filter((item) => item.category.id !== targetCategoryId && item.category.spendType === 'variable')
    .map((item) => ({ category: item.category, slack: item.limit - item.projected }))
    .filter((donor) => donor.slack >= shortfall)
    .sort((a, b) => b.slack - a.slack)
    .slice(0, 3);
}

/**
 * Decides what one extra purchase does to a budget.
 *  - yes:   the month still ends within budget
 *  - tight: the money is there, but only if daily spending slows down
 *  - no:    the purchase alone breaks the budget
 */
export function assessPurchase(budgetInput, amount) {
  const before = evaluateBudget(budgetInput);
  // The purchase is added as pending: it is committed money, but as a one-off it must
  // not push up the daily rate the rest of the month is projected with.
  const after = evaluateBudget({ ...budgetInput, pending: budgetInput.pending + amount });

  const verdicts = { 'on-track': 'yes', 'at-risk': 'tight', over: 'no' };
  return {
    verdict: verdicts[after.status],
    shortfall: Math.max(0, after.projected - after.limit),
    before,
    after,
  };
}
