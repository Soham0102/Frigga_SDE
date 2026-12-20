import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { addMonths, daysInMonth, elapsedDays, monthOf, monthRange } from '../utils/dates.js';
import { assessPurchase, evaluateBudget, findDonors } from './budgetEngine.js';

const HISTORY_MONTHS = 3;

/** Map of categoryId -> { spent, pending } for one month. */
async function getMonthSpending(userId, month) {
  const { start, end } = monthRange(month);
  const rows = await Transaction.aggregate([
    { $match: { user: userId, type: 'expense', date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: '$category',
        spent: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount', 0] } },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, '$amount', 0] } },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), { spent: row.spent, pending: row.pending }]));
}

/**
 * Average spending per day and category over the previous months. Months without any
 * expenses are skipped, so someone who joined last month is not averaged down to a third.
 */
async function getHistoricalRates(userId, month) {
  const { start, end } = monthRange(addMonths(month, -HISTORY_MONTHS), addMonths(month, -1));
  const rows = await Transaction.aggregate([
    { $match: { user: userId, type: 'expense', status: 'completed', date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { category: '$category', month: { $dateToString: { format: '%Y-%m', date: '$date' } } },
        total: { $sum: '$amount' },
      },
    },
  ]);

  const activeMonths = [...new Set(rows.map((row) => row._id.month))];
  if (activeMonths.length === 0) return null;
  const days = activeMonths.reduce((sum, activeMonth) => sum + daysInMonth(activeMonth), 0);

  const totals = new Map();
  for (const row of rows) {
    const key = String(row._id.category);
    totals.set(key, (totals.get(key) ?? 0) + row.total);
  }
  return { rateFor: (categoryId) => (totals.get(categoryId) ?? 0) / days };
}

/** Collects the input of the budget engine for every expense category. */
async function loadBudgetInputs(userId, month, today) {
  const [budget, categories, spending, history] = await Promise.all([
    Budget.findOne({ user: userId, month }),
    Category.find({ user: userId, type: 'expense' }).sort('createdAt _id'),
    getMonthSpending(userId, month),
    getHistoricalRates(userId, month),
  ]);
  const limits = new Map(
    (budget?.allocations ?? []).map((allocation) => [String(allocation.category), allocation.limit]),
  );

  return categories.map((category) => ({
    category: category.toPublic(),
    hasBudget: limits.has(category.id),
    input: {
      limit: limits.get(category.id) ?? 0,
      ...(spending.get(category.id) ?? { spent: 0, pending: 0 }),
      spendType: category.spendType,
      daysElapsed: elapsedDays(month, today),
      daysTotal: daysInMonth(month),
      historicalDailyRate: history ? history.rateFor(category.id) : null,
    },
  }));
}

const evaluateAll = (entries) =>
  entries
    .filter((entry) => entry.hasBudget)
    .map((entry) => ({ category: entry.category, ...evaluateBudget(entry.input) }));

const sumOf = (items, key) => items.reduce((sum, item) => sum + item[key], 0);

export async function getBudgetOverview(userId, month, today) {
  const entries = await loadBudgetInputs(userId, month, today);
  const items = evaluateAll(entries);

  return {
    month,
    daysElapsed: elapsedDays(month, today),
    daysTotal: daysInMonth(month),
    items,
    unbudgeted: entries
      .filter((entry) => !entry.hasBudget)
      .map((entry) => ({ category: entry.category, spent: entry.input.spent, pending: entry.input.pending })),
    totals: {
      limit: sumOf(items, 'limit'),
      spent: sumOf(items, 'spent'),
      pending: sumOf(items, 'pending'),
      remaining: sumOf(items, 'remaining'),
      projected: sumOf(items, 'projected'),
      safePerDay: sumOf(items, 'safePerDay'),
    },
  };
}

export async function saveBudget(userId, month, allocations) {
  const ids = allocations.map((allocation) => allocation.category);
  const owned = await Category.countDocuments({ _id: { $in: ids }, user: userId, type: 'expense' });
  if (owned !== ids.length) {
    throw ApiError.badRequest('Budgets can only be set for your own expense categories');
  }
  await Budget.findOneAndUpdate({ user: userId, month }, { allocations }, { upsert: true, runValidators: true });
}

export async function copyPreviousBudget(userId, month) {
  const previousMonth = addMonths(month, -1);
  const previous = await Budget.findOne({ user: userId, month: previousMonth });
  if (!previous?.allocations.length) {
    throw ApiError.badRequest(`There is no budget for ${previousMonth} to copy`);
  }
  if (await Budget.exists({ user: userId, month, 'allocations.0': { $exists: true } })) {
    throw ApiError.conflict('This month already has a budget');
  }
  const allocations = previous.allocations.map(({ category, limit }) => ({ category, limit }));
  await Budget.findOneAndUpdate({ user: userId, month }, { allocations }, { upsert: true });
}

/** Moves part of one category's limit to another one. */
export async function transferBudget(userId, month, { from, to, amount, today }) {
  const { items } = await getBudgetOverview(userId, month, today);
  const donor = items.find((item) => item.category.id === from);
  const receiver = items.find((item) => item.category.id === to);
  if (!donor || !receiver) throw ApiError.badRequest('Both categories need a budget for this month');
  if (donor.remaining < amount) {
    throw ApiError.badRequest(`${donor.category.name} does not have that much left`);
  }

  // Both limits change in one atomic update. The $gte condition is checked again by the
  // database, so two simultaneous transfers cannot take the same money twice.
  const result = await Budget.updateOne(
    {
      user: userId,
      month,
      allocations: { $elemMatch: { category: from, limit: { $gte: donor.spent + donor.pending + amount } } },
      'allocations.category': to,
    },
    { $inc: { 'allocations.$[donor].limit': -amount, 'allocations.$[receiver].limit': amount } },
    { arrayFilters: [{ 'donor.category': donor.category.id }, { 'receiver.category': receiver.category.id }] },
  );
  if (result.modifiedCount === 0) {
    throw ApiError.conflict('The budget was changed in the meantime. Please try again.');
  }
}

/** "Can I afford this?" for one purchase in the current month. */
export async function checkAffordability(userId, { category: categoryId, amount, today }) {
  const entries = await loadBudgetInputs(userId, monthOf(today), today);
  const entry = entries.find((candidate) => candidate.category.id === categoryId);
  if (!entry) throw ApiError.notFound('Expense category');
  if (!entry.hasBudget) {
    return { verdict: 'no-budget', category: entry.category, amount, donors: [] };
  }

  const assessment = assessPurchase(entry.input, amount);
  const donors =
    assessment.verdict === 'yes'
      ? []
      : findDonors(evaluateAll(entries), categoryId, assessment.shortfall);
  return { ...assessment, category: entry.category, amount, donors };
}
