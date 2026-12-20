import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { router } from './routes/index.js';

const clientBuild = fileURLToPath(new URL('../../client/dist', import.meta.url));

/** Builds the app without starting it, so tests can use it without opening a port. */
export function createApp() {
  const app = express();
  // One hosting proxy in front of the app; needed for the rate limiter to see real IPs.
  if (env.isProduction) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api', router);
  app.use('/api', notFoundHandler);

  // In production the API also serves the built React app from the same origin.
  if (env.isProduction && existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: clientBuild }));
  }

  app.use(errorHandler);
  return app;
}
