import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

export const app = createApp();

/** Gives each test file its own database, emptied before every test. */
export function useDatabase() {
  let mongo;
  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  });
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})));
  });
  afterAll(async () => {
    await disconnectDatabase();
    await mongo?.stop();
  });
}

/** Registers a user and returns a client that keeps the session cookie. */
export async function signUp(email = 'asha@example.com') {
  const client = request.agent(app);
  await client.post('/api/auth/register').send({ name: 'Asha', email, password: 'password123' }).expect(201);
  const { body } = await client.get('/api/categories').expect(200);
  const categoryId = (name) => body.categories.find((category) => category.name === name).id;
  return { client, categoryId };
}

export async function addTransaction(client, fields) {
  const { body } = await client
    .post('/api/transactions')
    .send({ description: 'Test entry', amount: 10_000, ...fields })
    .expect(201);
  return body.transaction;
}
