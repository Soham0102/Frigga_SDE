/** An error that is safe to show to the API client. */
export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields; // optional: { fieldName: 'what is wrong with it' }
  }

  static badRequest(message, fields) {
    return new ApiError(400, message, fields);
  }

  static unauthorized(message = 'Please sign in to continue') {
    return new ApiError(401, message);
  }

  static notFound(resource) {
    return new ApiError(404, `${resource} not found`);
  }

  static conflict(message, fields) {
    return new ApiError(409, message, fields);
  }
}
