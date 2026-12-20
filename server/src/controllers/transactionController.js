import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { addDays, parseDay } from '../utils/dates.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findOwnTransaction(req) {
  const transaction = await Transaction.findOne({ _id: req.valid.params.id, user: req.user._id });
  if (!transaction) throw ApiError.notFound('Transaction');
  return transaction;
}

/** The category decides whether a transaction is income or expense. */
async function applyChanges(transaction, { category: categoryId, date, ...changes }) {
  transaction.set(changes);
  if (date) transaction.date = parseDay(date);
  if (categoryId) {
    const category = await Category.findOne({ _id: categoryId, user: transaction.user });
    if (!category) throw ApiError.badRequest('Choose an existing category', { category: 'Category not found' });
    transaction.category = category._id;
    transaction.type = category.type;
  }

  // Money cannot have moved in the future. One day of tolerance covers users whose
  // time zone is ahead of the server.
  if (transaction.status === 'completed' && transaction.date > addDays(new Date(), 1)) {
    throw ApiError.badRequest('A future transaction must be marked as pending', {
      status: 'Use "Pending" for future dates',
    });
  }
  await transaction.save();
  return transaction.populate('category');
}

export async function listTransactions(req, res) {
  const { page, limit, search, from, to, sort, ...filters } = req.valid.query;
  const query = { user: req.user._id, ...filters };
  if (search) query.description = { $regex: escapeRegex(search), $options: 'i' };
  if (from || to) {
    query.date = {
      ...(from && { $gte: parseDay(from) }),
      ...(to && { $lt: addDays(parseDay(to), 1) }),
    };
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      // _id breaks ties, otherwise rows with the same date could repeat across pages.
      .sort(`${sort} -_id`)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('category'),
    Transaction.countDocuments(query),
  ]);
  res.json({
    transactions: transactions.map((transaction) => transaction.toPublic()),
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

export async function createTransaction(req, res) {
  const transaction = await applyChanges(new Transaction({ user: req.user._id }), req.valid.body);
  res.status(201).json({ transaction: transaction.toPublic() });
}

export async function updateTransaction(req, res) {
  const transaction = await applyChanges(await findOwnTransaction(req), req.valid.body);
  res.json({ transaction: transaction.toPublic() });
}

export async function deleteTransaction(req, res) {
  const transaction = await findOwnTransaction(req);
  await transaction.deleteOne();
  res.status(204).end();
}
