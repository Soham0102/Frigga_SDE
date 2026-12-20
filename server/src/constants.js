export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

/**
 * spendType drives the forecast:
 *  - variable: day-to-day spending (food, transport) that can be projected from a daily rate
 *  - fixed:    one-off bills (rent) where a daily rate would be meaningless
 */
export const DEFAULT_CATEGORIES = [
  { name: 'Food & Dining', type: 'expense', spendType: 'variable', color: 'orange' },
  { name: 'Transportation', type: 'expense', spendType: 'variable', color: 'red' },
  { name: 'Shopping', type: 'expense', spendType: 'variable', color: 'blue' },
  { name: 'Health', type: 'expense', spendType: 'variable', color: 'teal' },
  { name: 'Rent & Utilities', type: 'expense', spendType: 'fixed', color: 'violet' },
  { name: 'Entertainment', type: 'expense', spendType: 'variable', color: 'pink' },
  { name: 'Other', type: 'expense', spendType: 'variable', color: 'slate' },
  { name: 'Salary', type: 'income', color: 'teal' },
  { name: 'Freelance', type: 'income', color: 'blue' },
];

export const CATEGORY_COLORS = ['orange', 'red', 'blue', 'teal', 'violet', 'pink', 'slate'];
