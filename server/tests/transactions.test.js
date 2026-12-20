import { describe, expect, it } from 'vitest';
import { addTransaction, signUp, useDatabase } from './helpers.js';

useDatabase();

describe('transactions', () => {
  it('creates, updates and deletes an entry', async () => {
    const { client, categoryId } = await signUp();
    const created = await addTransaction(client, {
      description: '  Groceries ', amount: 45_050, category: categoryId('Food & Dining'), date: '2026-05-04',
    });
    expect(created).toMatchObject({ description: 'Groceries', amount: 45_050, type: 'expense', date: '2026-05-04', status: 'completed' });

    const { body } = await client.patch(`/api/transactions/${created.id}`).send({ amount: 50_000 }).expect(200);
    expect(body.transaction).toMatchObject({ amount: 50_000, description: 'Groceries' });

    await client.delete(`/api/transactions/${created.id}`).expect(204);
    await client.delete(`/api/transactions/${created.id}`).expect(404);
  });

  it('takes the type from the category', async () => {
    const { client, categoryId } = await signUp();
    const entry = await addTransaction(client, { category: categoryId('Salary'), date: '2026-05-01', type: 'expense' });
    expect(entry.type).toBe('income');
    const { body } = await client.patch(`/api/transactions/${entry.id}`).send({ category: categoryId('Health') });
    expect(body.transaction.type).toBe('expense');
  });

  it.each([
    ['amount', { amount: 0 }],
    ['amount', { amount: 10.5 }],
    ['amount', { amount: '100' }],
    ['date', { date: '2026-02-30' }],
    ['description', { description: '   ' }],
    ['category', { category: 'abc' }],
    ['category', { category: 'a'.repeat(24) }],
  ])('rejects an invalid %s: %o', async (field, change) => {
    const { client, categoryId } = await signUp();
    const valid = { description: 'Tea', amount: 2000, category: categoryId('Other'), date: '2026-05-04' };
    const response = await client.post('/api/transactions').send({ ...valid, ...change });
    expect(response.status).toBe(400);
    expect(response.body.error.fields).toHaveProperty(field);
  });

  it('allows future entries only as pending', async () => {
    const { client, categoryId } = await signUp();
    const future = { description: 'Trip', amount: 2000, category: categoryId('Other'), date: '2999-01-01' };
    await client.post('/api/transactions').send(future).expect(400);
    await client.post('/api/transactions').send({ ...future, status: 'pending' }).expect(201);
  });

  it('filters, searches, sorts and paginates', async () => {
    const { client, categoryId } = await signUp();
    const category = categoryId('Other');
    await addTransaction(client, { category, description: 'Book (used)', amount: 300, date: '2026-05-31' });
    await addTransaction(client, { category, description: 'Notebook', amount: 100, date: '2026-05-01' });
    await addTransaction(client, { category, description: 'Pen', amount: 200, date: '2026-06-01' });
    const list = async (query) => (await client.get('/api/transactions').query(query).expect(200)).body;
    const names = (body) => body.transactions.map((entry) => entry.description);

    expect(names(await list({}))).toEqual(['Pen', 'Book (used)', 'Notebook']);
    expect(names(await list({ search: 'BOOK', sort: 'amount' }))).toEqual(['Notebook', 'Book (used)']);
    // Brackets must be searched literally and not break the regular expression.
    expect(names(await list({ search: '(used' }))).toEqual(['Book (used)']);
    expect(names(await list({ from: '2026-05-01', to: '2026-05-31' }))).toEqual(['Book (used)', 'Notebook']);
    expect(await list({ limit: 2, page: 2 })).toMatchObject({
      transactions: [{ description: 'Notebook' }],
      pagination: { page: 2, limit: 2, total: 3, pages: 2 },
    });
  });

  it('keeps the data of two users apart', async () => {
    const asha = await signUp('asha@example.com');
    const ravi = await signUp('ravi@example.com');
    const entry = await addTransaction(asha.client, { category: asha.categoryId('Other'), date: '2026-05-04' });

    expect((await ravi.client.get('/api/transactions')).body.transactions).toEqual([]);
    await ravi.client.patch(`/api/transactions/${entry.id}`).send({ amount: 1 }).expect(404);
    await ravi.client.delete(`/api/transactions/${entry.id}`).expect(404);
    await ravi.client
      .post('/api/transactions')
      .send({ description: 'Sneaky', amount: 1, category: asha.categoryId('Other'), date: '2026-05-04' })
      .expect(400);
  });
});
