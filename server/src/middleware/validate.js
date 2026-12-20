import { ApiError } from '../utils/ApiError.js';

/**
 * Checks parts of the request against zod schemas and puts the parsed result on
 * `req.valid`. Controllers only read `req.valid`, so unchecked input never reaches a query.
 */
export function validate(schemas) {
  return (req, res, next) => {
    req.valid = {};
    const fields = {};

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        req.valid[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          const name = issue.path.join('.') || part;
          fields[name] ??= issue.message;
        }
      }
    }

    if (Object.keys(fields).length > 0) {
      throw ApiError.badRequest('Please check the highlighted fields', fields);
    }
    next();
  };
}
