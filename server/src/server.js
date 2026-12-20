import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { assertEnv, env } from './config/env.js';

async function start() {
  assertEnv();
  await connectDatabase(env.mongoUri);
  const server = createApp().listen(env.port, () => {
    console.log(`ExpenseFlow API is running on http://localhost:${env.port}`);
  });

  const stop = () => server.close(() => disconnectDatabase().then(() => process.exit(0)));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start().catch((error) => {
  console.error(`Could not start the server: ${error.message}`);
  process.exit(1);
});
