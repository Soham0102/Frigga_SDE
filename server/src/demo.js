/**
 * Runs the API against a temporary in-memory MongoDB filled with sample data, so the
 * project can be tried without installing a database. Data is lost when it stops.
 */
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

console.log('Starting an in-memory MongoDB (the first run downloads it, which can take a minute)...');
const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('expenseflow');
process.env.JWT_SECRET = randomBytes(32).toString('hex');

// Imported after the variables are set, because config/env.js reads them once on load.
const { connectDatabase } = await import('./config/db.js');
const { env } = await import('./config/env.js');
const { createApp } = await import('./app.js');
const { DEMO_LOGIN, seedDemoAccount } = await import('./services/sampleData.js');

await connectDatabase(env.mongoUri);
await seedDemoAccount();
createApp().listen(env.port, () => {
  console.log(`Demo API is running on http://localhost:${env.port}`);
  console.log(`Sign in with ${DEMO_LOGIN.email} / ${DEMO_LOGIN.password}`);
});
