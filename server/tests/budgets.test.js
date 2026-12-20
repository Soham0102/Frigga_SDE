import { describe, expect, it } from 'vitest';
import { addTransaction, signUp, useDatabase } from './helpers.js';

useDatabase();

const MONTH = '2026-05';
const today = `${MONTH}-10`;

/** Food: 1,000.00 of 2,000.00 spent by day 10, so it will run out. Shopping: untouched. */
async function setUpBudget() {
  const account = await signUp();
  const food = account.categoryId('Food & Dining');
  const shopping = account.categoryId('Shopping');
  await addTransaction(account.client, { category: food, amount: 100_000, date: '2026-05-05' });
  await account.client
    .put(`/api/budgets/${MONTH}`)
    .query({ today })
    .send({ allocations: [{ category: food, limit: 200_000 }, { category: shopping, limit: 300_000 }] })
    .expect(200);
  return { ...account, food, shopping };
}

const getBudget = async (client, month = MONTH) =>
  (await client.get(`/api/budgets/${month}`).query({ today }).expect(200)).body;

describe('budgets', () => {
  it('combines limits, spending and the forecast', async () => {
    const { client } = await setUpBudget();
    const budget = await getBudget(client);
    expect(budget).toMatchObject({ daysElapsed: 10, daysTotal: 31, totals: { limit: 500_000, spent: 100_000 } });
    expect(budget.items[0]).toMatchObject({ status: 'at-risk', projected: 310_000, runsOutOnDay: 20 });
    expect(budget.items[1]).toMatchObject({ status: 'on-track', projected: 0 });
    expect(budget.unbudgeted).toHaveLength(5);
  });

  it('uses recent months as history', async () => {
    const { client, food } = await setUpBudget();
    // April has 30 days, so this is a history of 10.00 per day.
    await addTransaction(client, { category: food, amount: 30_000, date: '2026-04-15' });
    const [item] = (await getBudget(client)).items;
    const expectedRate = (10 / 31) * 10_000 + (21 / 31) * 1000;
    expect(item.dailyRate).toBe(Math.round(expectedRate));
  });

  it('rejects duplicate, foreign and income categories', async () => {
    const { client, food, categoryId } = await setUpBudget();
    const other = await signUp('ravi@example.com');
    const save = (allocations) => client.put(`/api/budgets/${MONTH}`).query({ today }).send({ allocations });
    await save([{ category: food, limit: 1 }, { category: food, limit: 2 }]).expect(400);
    await save([{ category: other.categoryId('Shopping'), limit: 1 }]).expect(400);
    await save([{ category: categoryId('Salary'), limit: 1 }]).expect(400);
  });

  it('copies the previous month once', async () => {
    const { client } = await setUpBudget();
    const copy = (month) => client.post(`/api/budgets/${month}/copy-previous`).query({ today });
    const { body } = await copy('2026-06').expect(200);
    expect(body.totals.limit).toBe(500_000);
    await copy('2026-06').expect(409);
    await copy('2027-01').expect(400);
  });

  it('moves money between categories without changing the total', async () => {
    const { client, food, shopping } = await setUpBudget();
    const transfer = (data) => client.post(`/api/budgets/${MONTH}/transfer`).query({ today }).send(data);

    const { body } = await transfer({ from: shopping, to: food, amount: 110_000 }).expect(200);
    expect(body.items.map((item) => item.limit)).toEqual([310_000, 190_000]);
    expect(body.items[0].status).toBe('on-track');
    expect(body.totals.limit).toBe(500_000);

    await transfer({ from: shopping, to: food, amount: 190_001 }).expect(400);
    await transfer({ from: food, to: food, amount: 1 }).expect(400);
  });

  it('never takes the same money twice when transfers run at the same time', async () => {
    const { client, food, shopping } = await setUpBudget();
    const responses = await Promise.all(
      [1, 2, 3].map(() =>
        client.post(`/api/budgets/${MONTH}/transfer`).query({ today }).send({ from: shopping, to: food, amount: 200_000 }),
      ),
    );
    expect(responses.filter((response) => response.status === 200)).toHaveLength(1);
    expect((await getBudget(client)).items.map((item) => item.limit)).toEqual([400_000, 100_000]);
  });
});

describe('can I afford this', () => {
  it('answers and suggests where the money could come from', async () => {
    const { client, food, shopping, categoryId } = await setUpBudget();
    const ask = async (category, amount) =>
      (await client.post('/api/insights/afford').send({ category, amount, today }).expect(200)).body;

    expect(await ask(shopping, 50_000)).toMatchObject({ verdict: 'yes', shortfall: 0, donors: [] });
    expect(await ask(food, 50_000)).toMatchObject({
      verdict: 'tight', shortfall: 160_000, donors: [{ category: { id: shopping }, slack: 300_000 }],
    });
    expect(await ask(food, 150_000)).toMatchObject({ verdict: 'no', shortfall: 260_000 });
    expect(await ask(categoryId('Health'), 100)).toMatchObject({ verdict: 'no-budget' });
    await client.post('/api/insights/afford').send({ category: categoryId('Salary'), amount: 100, today }).expect(404);
  });
});
