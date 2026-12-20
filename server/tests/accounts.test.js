import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { addTransaction, app, signUp, useDatabase } from './helpers.js';

useDatabase();

describe('accounts', () => {
  it('registers, stores only a hash and creates starter categories', async () => {
    const { client } = await signUp();
    const user = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    expect(user.passwordHash).not.toContain('password123');

    const { body } = await client.get('/api/categories');
    expect(body.categories).toHaveLength(9);
    expect((await client.get('/api/auth/me')).body.user).toEqual({
      id: user.id, name: 'Asha', email: 'asha@example.com', currency: 'INR',
    });
  });

  it('reports every invalid field at once', async () => {
    const response = await request(app).post('/api/auth/register').send({ name: ' ', email: 'nope', password: 'short' });
    expect(response.status).toBe(400);
    expect(Object.keys(response.body.error.fields)).toEqual(['name', 'email', 'password']);
  });

  it('rejects a duplicate email regardless of case', async () => {
    await signUp();
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'ASHA@example.com', password: 'password123' });
    expect(response.status).toBe(409);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await signUp();
    const attempt = (email) => request(app).post('/api/auth/login').send({ email, password: 'wrong-password' });
    const [known, unknown] = [await attempt('asha@example.com'), await attempt('nobody@example.com')];
    expect(known.status).toBe(401);
    expect(unknown.body).toEqual(known.body);
  });

  it('signs in with an httpOnly cookie and signs out again', async () => {
    await signUp();
    const client = request.agent(app);
    const login = await client.post('/api/auth/login').send({ email: 'asha@example.com', password: 'password123' });
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);

    await client.get('/api/auth/me').expect(200);
    await client.post('/api/auth/logout').expect(204);
    await client.get('/api/auth/me').expect(401);
  });

  it('refuses requests without a session or with a forged token', async () => {
    await request(app).get('/api/transactions').expect(401);
    await request(app).get('/api/transactions').set('Cookie', 'expenseflow_token=forged').expect(401);
  });

  it('does not accept query operators in place of a password', async () => {
    await signUp();
    await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: { $ne: null } }).expect(400);
  });
});

describe('categories', () => {
  it('rejects a duplicate name, ignoring case', async () => {
    const { client } = await signUp();
    const response = await client.post('/api/categories').send({ name: 'shopping', type: 'expense', color: 'blue' });
    expect(response.status).toBe(409);
    expect(response.body.error.fields).toEqual({ name: 'Already in use' });
  });

  it('refuses to delete a category that is in use', async () => {
    const { client, categoryId } = await signUp();
    await addTransaction(client, { category: categoryId('Health'), date: '2026-05-04' });
    await client.delete(`/api/categories/${categoryId('Health')}`).expect(409);
    await client.delete(`/api/categories/${categoryId('Other')}`).expect(204);
  });
});

describe('errors', () => {
  it('answers unknown routes and malformed JSON with the standard format', async () => {
    const { client } = await signUp();
    const missing = await client.get('/api/nothing-here');
    expect(missing.status).toBe(404);
    const malformed = await client.post('/api/transactions').type('json').send('{"amount":');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.message).toBe('Request body is not valid JSON');
  });
});
