// errors.js
// Every error leaves the API in the same JSON shape:
// { "error": { "code": "...", "message": "...", "details": [...] } }

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function sendError(res, status, code, message, details) {
  const body = { error: { code, message } };
  if (details && details.length > 0) body.error.details = details;
  res.status(status).json(body);
}

export function notFoundHandler(req, res) {
  sendError(res, 404, 'NOT_FOUND', 'The requested resource was not found.');
}

// Express calls this when any route throws. We log the error type only,
// never the request body, so customer names and phone numbers stay out of the logs.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return sendError(res, err.status, err.code, err.message, err.details);
  }
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (err.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  }
  console.error(`[error] ${req.method} ${req.baseUrl}${req.route?.path ?? ''}: ${err.name}`);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}
