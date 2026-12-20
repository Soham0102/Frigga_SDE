import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';

async function findOwnCategory(req) {
  const category = await Category.findOne({ _id: req.valid.params.id, user: req.user._id });
  if (!category) throw ApiError.notFound('Category');
  return category;
}

/** The unique index decides; this only turns its error into a message for the name field. */
async function saveWithUniqueName(category) {
  try {
    await category.save();
  } catch (error) {
    if (error.code !== 11000) throw error;
    throw ApiError.conflict('You already have a category with this name', { name: 'Already in use' });
  }
}

export async function listCategories(req, res) {
  const [categories, counts] = await Promise.all([
    Category.find({ user: req.user._id }).sort('createdAt _id'),
    Transaction.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);
  const countById = new Map(counts.map((row) => [String(row._id), row.count]));
  res.json({
    categories: categories.map((category) => ({
      ...category.toPublic(),
      transactionCount: countById.get(category.id) ?? 0,
    })),
  });
}

export async function createCategory(req, res) {
  const category = new Category({ ...req.valid.body, user: req.user._id });
  await saveWithUniqueName(category);
  res.status(201).json({ category: category.toPublic() });
}

export async function updateCategory(req, res) {
  const category = await findOwnCategory(req);
  category.set(req.valid.body);
  await saveWithUniqueName(category);
  res.json({ category: category.toPublic() });
}

export async function deleteCategory(req, res) {
  const category = await findOwnCategory(req);
  // Deleting it anyway would leave transactions without a category and change old reports.
  if (await Transaction.exists({ category: category._id })) {
    throw ApiError.conflict('This category still has transactions. Move or delete them first.');
  }
  await Budget.updateMany(
    { user: req.user._id },
    { $pull: { allocations: { category: category._id } } },
  );
  await category.deleteOne();
  res.status(204).end();
}
