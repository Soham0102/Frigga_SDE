import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { addDays, addMonths, daysInMonth, formatDay, listMonths, monthOf, monthRange, parseDay } from '../utils/dates.js';

/** Analytics describe money that has actually moved, so pending entries are left out. */
const completed = (userId, start, end) => ({
  user: userId,
  status: 'completed',
  date: { $gte: start, $lt: end },
});

async function sumByType(userId, start, end) {
  const rows = await Transaction.aggregate([
    { $match: completed(userId, start, end) },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);
  const totals = { income: 0, expense: 0 };
  for (const row of rows) totals[row._id] = row.total;
  return totals;
}

/** Percentage change with one decimal, or null when there is nothing to compare with. */
export function percentChange(current, previous) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/**
 * Totals of a month next to the previous month. A running month is compared with the same
 * number of days: 12 days of December against all of November would always look like a drop.
 */
export async function getSummary(userId, month, today) {
  const current = monthRange(month);
  const previousMonth = addMonths(month, -1);
  const previous = monthRange(previousMonth);

  const isRunning = month === monthOf(today);
  if (isRunning) {
    const day = Number(today.slice(8, 10));
    current.end = addDays(parseDay(today), 1);
    previous.end = addDays(previous.start, Math.min(day, daysInMonth(previousMonth)));
  }

  const [now, before] = await Promise.all([
    sumByType(userId, current.start, current.end),
    sumByType(userId, previous.start, previous.end),
  ]);
  return {
    month,
    comparedWith: { from: formatDay(previous.start), to: formatDay(addDays(previous.end, -1)) },
    income: { total: now.income, change: percentChange(now.income, before.income) },
    expense: { total: now.expense, change: percentChange(now.expense, before.expense) },
  };
}

/** Totals per category for a range of months, largest first. */
export async function getCategoryTotals(userId, type, fromMonth, toMonth = fromMonth) {
  const { start, end } = monthRange(fromMonth, toMonth);
  const rows = await Transaction.aggregate([
    { $match: { ...completed(userId, start, end), type } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  const categories = await Category.find({ _id: { $in: rows.map((row) => row._id) } });
  const byId = new Map(categories.map((category) => [category.id, category.toPublic()]));
  return rows.map((row) => ({ category: byId.get(String(row._id)), total: row.total, count: row.count }));
}

async function firstMonthInRange(userId, range, currentMonth) {
  if (range === '6m') return addMonths(currentMonth, -5);
  if (range === 'ytd') return `${currentMonth.slice(0, 4)}-01`;
  const oldest = await Transaction.findOne({ user: userId, status: 'completed' }).sort('date');
  const oldestMonth = oldest ? monthOf(formatDay(oldest.date)) : currentMonth;
  const earliestAllowed = addMonths(currentMonth, -35);
  return oldestMonth < earliestAllowed ? earliestAllowed : oldestMonth;
}

/**
 * Monthly spending of the three largest variable categories, with zeros for empty months.
 * Fixed bills are left out: rent is a flat line that squeezes everything else together.
 */
export async function getTrends(userId, range, today) {
  const currentMonth = monthOf(today);
  const firstMonth = await firstMonthInRange(userId, range, currentMonth);
  const top = (await getCategoryTotals(userId, 'expense', firstMonth, currentMonth))
    .filter((entry) => entry.category.spendType === 'variable')
    .slice(0, 3);

  const { start, end } = monthRange(firstMonth, currentMonth);
  const rows = await Transaction.aggregate([
    {
      $match: {
        ...completed(userId, start, end),
        // Aggregations do not cast strings to ObjectIds the way find() does.
        category: { $in: top.map((entry) => new mongoose.Types.ObjectId(entry.category.id)) },
      },
    },
    {
      $group: {
        _id: { category: '$category', month: { $dateToString: { format: '%Y-%m', date: '$date' } } },
        total: { $sum: '$amount' },
      },
    },
  ]);
  const totals = new Map(rows.map((row) => [`${row._id.month}:${row._id.category}`, row.total]));

  return {
    categories: top.map((entry) => entry.category),
    points: listMonths(firstMonth, currentMonth).map((month) => ({
      month,
      values: Object.fromEntries(
        top.map(({ category }) => [category.id, totals.get(`${month}:${category.id}`) ?? 0]),
      ),
    })),
  };
}

export async function getReport(userId, from, to) {
  const { start, end } = monthRange(from, to);
  const [monthly, expenses, incomes] = await Promise.all([
    Transaction.aggregate([
      { $match: completed(userId, start, end) },
      {
        $group: {
          _id: { type: '$type', month: { $dateToString: { format: '%Y-%m', date: '$date' } } },
          total: { $sum: '$amount' },
        },
      },
    ]),
    getCategoryTotals(userId, 'expense', from, to),
    getCategoryTotals(userId, 'income', from, to),
  ]);

  const totals = new Map(monthly.map((row) => [`${row._id.month}:${row._id.type}`, row.total]));
  const months = listMonths(from, to).map((month) => ({
    month,
    income: totals.get(`${month}:income`) ?? 0,
    expense: totals.get(`${month}:expense`) ?? 0,
  }));
  const income = months.reduce((sum, row) => sum + row.income, 0);
  const expense = months.reduce((sum, row) => sum + row.expense, 0);

  return {
    from,
    to,
    income,
    expense,
    net: income - expense,
    savingsRate: income > 0 ? Math.round(((income - expense) / income) * 1000) / 10 : null,
    months,
    expenses,
    incomes,
  };
}
