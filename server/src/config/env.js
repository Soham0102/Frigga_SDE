import 'dotenv/config';

const { PORT, MONGODB_URI, JWT_SECRET, NODE_ENV } = process.env;

export const env = {
  port: Number(PORT) || 5000,
  mongoUri: MONGODB_URI,
  jwtSecret: JWT_SECRET,
  isProduction: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
};

/** Fail at startup with a readable message instead of on the first request. */
export function assertEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push('MONGODB_URI');
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `Missing environment variables: ${missing.join(', ')}. Copy server/.env.example to server/.env, or use "npm run demo".`,
    );
  }
}
