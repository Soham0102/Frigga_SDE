import { describe, expect, it } from 'vitest';
import { addTransaction, signUp, useDatabase } from './helpers.js';

useDatabase();

async function setUpHistory() {
  const account = await signUp();
  const { client, categoryId } = account;
  const food = categoryId('Food & Dining');
  await addTransaction(client, { category: categoryId('Salary'), amount: 500_000, date: '2026-05-01' });
  await addTransaction(client, { category: food, amount: 100_000, date: '2026-04-05' });
  await addTransaction(client, { category: food, amount: 900_000, date: '2026-04-25' });
  await addTransaction(client, { category: food, amount: 120_000, date: '2026-05-05' });
  await addTransaction(client, { category: categoryId('Health'), amount: 30_000, date: '2026-05-06' });
  await addTransaction(client, { category: food, amount: 70_000, date: '2026-05-07', status: 'pending' });
  return { ...account, food };
}

describe('analytics', () => {
  it('compares a running month with the same days of the previous one', async () => {
    const { client } = await setUpHistory();
    const { body } = await client.get('/api/analytics/summary').query({ month: '2026-05', today: '2026-05-10' }).expect(200);
    expect(body.comparedWith).toEqual({ from: '2026-04-01', to: '2026-04-10' });
    expect(body.expense).toEqual({ total: 150_000, change: 50 }); // 1,500 against 1,000, not 10,000
    expect(body.income).toEqual({ total: 500_000, change: null });
    expect(body.breakdown.map((row) => row.total)).toEqual([120_000, 30_000]);
  });

  it('does not run past the end of a shorter previous month', async () => {
    const { client } = await signUp();
    const { body } = await client.get('/api/analytics/summary').query({ month: '2026-03', today: '2026-03-31' });
    expect(body.comparedWith).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });

  it('fills empty months in the trend with zero', async () => {
    const { client, food } = await setUpHistory();
    const { body } = await client.get('/api/analytics/trends').query({ range: 'ytd', today: '2026-05-10' }).expect(200);
    expect(body.points.map((point) => point.values[food])).toEqual([0, 0, 0, 1_000_000, 120_000]);
  });

  it('leaves fixed bills out of the trend', async () => {
    const { client, food, categoryId } = await setUpHistory();
    await addTransaction(client, { category: categoryId('Rent & Utilities'), amount: 9_000_000, date: '2026-05-01' });
    const { body } = await client.get('/api/analytics/trends').query({ today: '2026-05-10' }).expect(200);
    expect(body.categories.map((category) => category.id)).toEqual([food, categoryId('Health')]);
  });

  it('returns an empty trend for a new account', async () => {
    const { client } = await signUp();
    const { body } = await client.get('/api/analytics/trends').query({ range: 'all', today: '2026-05-10' }).expect(200);
    expect(body).toEqual({ categories: [], points: [{ month: '2026-05', values: {} }] });
  });
});

describe('reports', () => {
  it('summarises a range of months', async () => {
    const { client } = await setUpHistory();
    const { body } = await client.get('/api/reports').query({ from: '2026-04', to: '2026-05' }).expect(200);
    expect(body).toMatchObject({ income: 500_000, expense: 1_150_000, net: -650_000, savingsRate: -130 });
    expect(body.months).toEqual([
      { month: '2026-04', income: 0, expense: 1_000_000 },
      { month: '2026-05', income: 500_000, expense: 150_000 },
    ]);
  });

  it('validates the range', async () => {
    const { client } = await signUp();
    await client.get('/api/reports').query({ from: '2026-05', to: '2026-04' }).expect(400);
    await client.get('/api/reports').query({ from: '2020-01', to: '2026-04' }).expect(400);
  });

  it('exports every entry as CSV, pending ones included', async () => {
    const { client } = await setUpHistory();
    const response = await client.get('/api/reports/export.csv').query({ from: '2026-05', to: '2026-05' }).expect(200);
    expect(response.headers['content-disposition']).toContain('expenseflow_2026-05_2026-05.csv');
    const lines = response.text.replace('\uFEFF', '').split('\r\n');
    expect(lines).toHaveLength(5);
    expect(lines[0]).toBe('Date,Description,Category,Type,Status,Amount (INR),Note');
    expect(lines[1]).toBe('2026-05-01,Test entry,Salary,income,completed,5000,');
  });
});
