import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFoundHandler(req) {
  throw new ApiError(404, `No route for ${req.method} ${req.originalUrl}`);
}

/** Translates library errors to ApiError. Anything unknown stays a 500. */
function normalise(error) {
  if (error instanceof ApiError) return error;
  if (error.type === 'entity.parse.failed') return ApiError.badRequest('Request body is not valid JSON');
  if (error.type === 'entity.too.large') return new ApiError(413, 'Request body is too large');
  if (error.code === 11000) return ApiError.conflict('That already exists');
  return new ApiError(500, 'Something went wrong on our side. Please try again.');
}

// Express recognises error handlers by their four parameters.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  const apiError = normalise(error);
  // Details of unexpected errors go to the log, never to the client.
  if (apiError.status === 500 && !env.isTest) console.error(error);
  res.status(apiError.status).json({
    error: { message: apiError.message, fields: apiError.fields },
  });
}
