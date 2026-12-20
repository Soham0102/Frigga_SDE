import { connectDatabase, disconnectDatabase } from './config/db.js';
import { assertEnv, env } from './config/env.js';
import { DEMO_LOGIN, seedDemoAccount } from './services/sampleData.js';

try {
  assertEnv();
  await connectDatabase(env.mongoUri);
  const { transactions } = await seedDemoAccount();
  console.log(`Created ${transactions} transactions. Sign in with ${DEMO_LOGIN.email} / ${DEMO_LOGIN.password}`);
} catch (error) {
  console.error(`Seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
