import { Transaction } from '../models/Transaction.js';
import { getCategoryTotals, getReport, getSummary, getTrends } from '../services/analyticsService.js';
import { toCsv } from '../utils/csv.js';
import { formatDay, monthRange } from '../utils/dates.js';

export async function summary(req, res) {
  const { month, today } = req.valid.query;
  const [totals, breakdown] = await Promise.all([
    getSummary(req.user._id, month, today),
    getCategoryTotals(req.user._id, 'expense', month),
  ]);
  res.json({ ...totals, breakdown });
}

export async function trends(req, res) {
  const { range, today } = req.valid.query;
  res.json(await getTrends(req.user._id, range, today));
}

export async function report(req, res) {
  const { from, to } = req.valid.query;
  res.json(await getReport(req.user._id, from, to));
}

export async function exportCsv(req, res) {
  const { from, to } = req.valid.query;
  const { start, end } = monthRange(from, to);
  const transactions = await Transaction.find({ user: req.user._id, date: { $gte: start, $lt: end } })
    .sort('date _id')
    .populate('category');

  const csv = toCsv(
    ['Date', 'Description', 'Category', 'Type', 'Status', `Amount (${req.user.currency})`, 'Note'],
    transactions.map((item) => [
      formatDay(item.date),
      item.description,
      item.category.name,
      item.type,
      item.status,
      item.amount / 100,
      item.note,
    ]),
  );
  res.attachment(`expenseflow_${from}_${to}.csv`).type('text/csv');
  // The byte order mark makes Excel read the file as UTF-8.
  res.send(`\uFEFF${csv}`);
}
