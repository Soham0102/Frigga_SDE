import { DEFAULT_CATEGORIES } from '../constants.js';
import { Budget } from '../models/Budget.js';
import { Category } from '../models/Category.js';
import { Transaction } from '../models/Transaction.js';
import { User } from '../models/User.js';
import { addMonths, daysInMonth, formatDay, monthOf, parseDay } from '../utils/dates.js';

export const DEMO_LOGIN = { email: 'demo@expenseflow.app', password: 'demo1234' };
const MONTHS_OF_HISTORY = 14;

const rupees = (value) => Math.round(value) * 100;

/** Small seeded generator, so the sample data is the same on every run. */
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// [description, lowest price, highest price]; `visits` is the number of purchases per month.
const HABITS = {
  'Food & Dining': {
    visits: 13,
    items: [['BigBasket groceries', 650, 1400], ['Swiggy order', 220, 560], ['Cafe Coffee Day', 160, 380], ['Dinner with friends', 700, 1500], ['Vegetable market', 120, 340]],
  },
  Transportation: {
    visits: 9,
    items: [['Uber ride', 140, 460], ['Metro card recharge', 300, 500], ['Petrol', 600, 1100], ['Auto rickshaw', 60, 180]],
  },
  Shopping: {
    visits: 4,
    items: [['Amazon order', 450, 2400], ['Myntra', 800, 2200], ['Decathlon', 600, 1900], ['Stationery', 120, 400]],
  },
  Health: {
    visits: 2,
    items: [['Apollo Pharmacy', 180, 750], ['Dental check-up', 600, 1200], ['Vitamins', 350, 700]],
  },
  Entertainment: {
    visits: 4,
    items: [['PVR Cinemas', 320, 780], ['BookMyShow', 400, 1200], ['Bowling night', 450, 900], ['Steam game', 300, 900]],
  },
  Other: { visits: 2, items: [['Haircut', 200, 450], ['Gift', 400, 1200], ['Laundry', 150, 350]] },
};

const BILLS = [
  { description: 'Apartment rent', price: 14500, day: 1 },
  { description: 'Electricity bill', price: 1240, day: 6, varies: 500 },
  { description: 'Airtel broadband', price: 799, day: 9 },
  { description: 'Water bill', price: 350, day: 27 },
];

const BUDGET = {
  'Food & Dining': 12000,
  Transportation: 5500,
  Shopping: 9000,
  Health: 2500,
  'Rent & Utilities': 17500,
  Entertainment: 3500,
  Other: 2000,
};

function buildMonth(month, age, today, random) {
  const days = daysInMonth(month);
  const entries = [];
  const add = (category, description, price, day) => {
    const date = `${month}-${String(Math.min(day, days)).padStart(2, '0')}`;
    entries.push({ category, description, amount: rupees(price), date: parseDay(date), status: date > today ? 'pending' : 'completed' });
  };
  const between = (low, high) => low + random() * (high - low);

  add('Salary', 'Monthly salary', age > 6 ? 58000 : 64000, 1);
  if (random() > 0.35) add('Freelance', 'Website project', between(5000, 14000), 12);
  for (const bill of BILLS) add('Rent & Utilities', bill.description, bill.price + random() * (bill.varies ?? 0), bill.day);

  // Festive months cost more, which gives the trend chart its shape.
  const season = ['10', '11', '12'].includes(month.slice(5)) ? 1.25 : 0.85 + random() * 0.3;
  for (const [category, { visits, items }] of Object.entries(HABITS)) {
    for (let visit = 0; visit < visits; visit += 1) {
      const [description, low, high] = items[Math.floor(random() * items.length)];
      const day = Math.min(days, 1 + Math.floor(((visit + random()) / visits) * days));
      // Everyday spending is not known in advance, only bills are.
      if (`${month}-${String(day).padStart(2, '0')}` <= today) add(category, description, between(low, high) * season, day);
    }
  }
  return entries;
}

/** Replaces the demo account. Other accounts are not touched. */
export async function seedDemoAccount(now = new Date()) {
  const existing = await User.findOne({ email: DEMO_LOGIN.email });
  if (existing) {
    await Promise.all([Transaction, Budget, Category].map((model) => model.deleteMany({ user: existing._id })));
    await existing.deleteOne();
  }

  const user = await User.create({
    name: 'Aarav Mehta',
    email: DEMO_LOGIN.email,
    passwordHash: await User.hashPassword(DEMO_LOGIN.password),
    currency: 'INR',
  });
  const categories = await Category.insertMany(DEFAULT_CATEGORIES.map((category) => ({ ...category, user: user._id })));
  const byName = new Map(categories.map((category) => [category.name, category]));

  const today = formatDay(now);
  const random = createRandom(7);
  const months = Array.from({ length: MONTHS_OF_HISTORY }, (_, index) => addMonths(monthOf(today), index - MONTHS_OF_HISTORY + 1));

  const transactions = months.flatMap((month, index) =>
    buildMonth(month, MONTHS_OF_HISTORY - 1 - index, today, random).map((entry) => {
      const category = byName.get(entry.category);
      return { ...entry, category: category._id, type: category.type, user: user._id };
    }),
  );
  await Transaction.insertMany(transactions);
  await Budget.insertMany(
    months.slice(-3).map((month) => ({
      user: user._id,
      month,
      allocations: Object.entries(BUDGET).map(([name, limit]) => ({ category: byName.get(name)._id, limit: rupees(limit) })),
    })),
  );
  return { transactions: transactions.length };
}
