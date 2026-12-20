import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import * as analytics from '../controllers/analyticsController.js';
import * as auth from '../controllers/authController.js';
import * as budgets from '../controllers/budgetController.js';
import * as categories from '../controllers/categoryController.js';
import * as transactions from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as v from '../validators/index.js';

export const router = Router();

// Slows down password guessing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => env.isTest,
  handler: (req, res) =>
    res.status(429).json({ error: { message: 'Too many attempts. Please try again in 15 minutes.' } }),
});

router.get('/health', (req, res) => res.json({ status: 'ok' }));

router.post('/auth/register', authLimiter, validate({ body: v.registerBody }), auth.register);
router.post('/auth/login', authLimiter, validate({ body: v.loginBody }), auth.login);
router.post('/auth/logout', auth.logout);

// Everything below needs a signed-in user.
router.use(requireAuth);

router.get('/auth/me', auth.getProfile);
router.patch('/auth/me', validate({ body: v.profileBody }), auth.updateProfile);

router.get('/categories', categories.listCategories);
router.post('/categories', validate({ body: v.createCategoryBody }), categories.createCategory);
router.patch('/categories/:id', validate({ params: v.idParams, body: v.updateCategoryBody }), categories.updateCategory);
router.delete('/categories/:id', validate({ params: v.idParams }), categories.deleteCategory);

router.get('/transactions', validate({ query: v.listTransactionsQuery }), transactions.listTransactions);
router.post('/transactions', validate({ body: v.createTransactionBody }), transactions.createTransaction);
router.patch(
  '/transactions/:id',
  validate({ params: v.idParams, body: v.updateTransactionBody }),
  transactions.updateTransaction,
);
router.delete('/transactions/:id', validate({ params: v.idParams }), transactions.deleteTransaction);

const budgetRequest = { params: v.monthParams, query: v.todayQuery };
router.get('/budgets/:month', validate(budgetRequest), budgets.getBudget);
router.put('/budgets/:month', validate({ ...budgetRequest, body: v.saveBudgetBody }), budgets.putBudget);
router.post('/budgets/:month/copy-previous', validate(budgetRequest), budgets.copyBudget);
router.post('/budgets/:month/transfer', validate({ ...budgetRequest, body: v.transferBody }), budgets.moveBudget);
router.post('/insights/afford', validate({ body: v.affordBody }), budgets.checkPurchase);

router.get('/analytics/summary', validate({ query: v.monthQuery }), analytics.summary);
router.get('/analytics/trends', validate({ query: v.trendsQuery }), analytics.trends);
router.get('/reports', validate({ query: v.reportQuery }), analytics.report);
router.get('/reports/export.csv', validate({ query: v.reportQuery }), analytics.exportCsv);
