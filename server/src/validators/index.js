import { z } from 'zod';
import { CATEGORY_COLORS, CURRENCIES } from '../constants.js';
import { isValidDay, isValidMonth, listMonths } from '../utils/dates.js';

const MAX_AMOUNT = 100_000_000_000; // 1 billion in major units, far below the safe integer limit
const MAX_REPORT_MONTHS = 36;

const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const day = z.string({ error: 'Choose a date' }).refine(isValidDay, 'Use a real date in YYYY-MM-DD format');
const month = z.string({ error: 'Choose a month' }).refine(isValidMonth, 'Use a month in YYYY-MM format');
const amount = z
  .number({ error: 'Enter an amount' })
  .int('Amount must be in whole minor units')
  .min(1, 'Amount must be more than zero')
  .max(MAX_AMOUNT, 'Amount is too large');
const text = (label, max) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} can have at most ${max} characters`);

const atLeastOneField = [
  (data) => Object.keys(data).length > 0,
  { message: 'Send at least one field to update' },
];

export const idParams = z.object({ id });
export const monthParams = z.object({ month });
export const todayQuery = z.object({ today: day });

// ---- Account
export const registerBody = z.object({
  name: text('Name', 60),
  email: z.string({ error: 'Email is required' }).trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  // bcrypt ignores everything after 72 bytes, so do not accept longer passwords.
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Use at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
  currency: z.enum(CURRENCIES).optional(),
});
export const loginBody = z.object({
  email: z.string({ error: 'Email is required' }).trim().toLowerCase().min(1, 'Email is required'),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
export const profileBody = z
  .object({ name: text('Name', 60), currency: z.enum(CURRENCIES) })
  .partial()
  .refine(...atLeastOneField);

// ---- Categories
const categoryFields = z.object({
  name: text('Name', 40),
  spendType: z.enum(['variable', 'fixed']),
  color: z.enum(CATEGORY_COLORS),
});
export const createCategoryBody = categoryFields.extend({
  type: z.enum(['income', 'expense']),
  spendType: z.enum(['variable', 'fixed']).default('variable'),
});
export const updateCategoryBody = categoryFields.partial().refine(...atLeastOneField);

// ---- Transactions
const transactionFields = z.object({
  description: text('Description', 120),
  amount,
  category: z.string({ error: 'Choose a category' }).regex(/^[a-f\d]{24}$/i, 'Choose a category'),
  date: day,
  status: z.enum(['completed', 'pending']),
  note: z.string().trim().max(300, 'Note can have at most 300 characters'),
});
export const createTransactionBody = transactionFields.extend({
  status: z.enum(['completed', 'pending']).default('completed'),
  note: z.string().trim().max(300, 'Note can have at most 300 characters').default(''),
});
export const updateTransactionBody = transactionFields.partial().refine(...atLeastOneField);
export const listTransactionsQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  type: z.enum(['income', 'expense']).optional(),
  status: z.enum(['completed', 'pending']).optional(),
  category: id.optional(),
  from: day.optional(),
  to: day.optional(),
  sort: z.enum(['date', '-date', 'amount', '-amount']).default('-date'),
});

// ---- Budgets and insights
export const saveBudgetBody = z.object({
  allocations: z
    .array(z.object({ category: id, limit: amount }))
    .max(100)
    .refine(
      (items) => new Set(items.map((item) => item.category)).size === items.length,
      'Each category can only have one limit',
    ),
});
export const transferBody = z
  .object({ from: id, to: id, amount })
  .refine((data) => data.from !== data.to, { path: ['to'], message: 'Choose two different categories' });
export const affordBody = z.object({ category: id, amount, today: day });

// ---- Analytics and reports
export const monthQuery = z.object({ month, today: day });
export const trendsQuery = z.object({ range: z.enum(['6m', 'ytd', 'all']).default('6m'), today: day });
export const reportQuery = z
  .object({ from: month, to: month })
  .refine((data) => data.from <= data.to, { path: ['to'], message: 'End month must not be before the start month' })
  .refine((data) => listMonths(data.from, data.to).length <= MAX_REPORT_MONTHS, {
    path: ['from'],
    message: `A report can cover at most ${MAX_REPORT_MONTHS} months`,
  });
