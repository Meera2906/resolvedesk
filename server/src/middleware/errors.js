export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function notFoundRoute(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

// Express recognises error handlers by their four arguments.
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let message = 'Something went wrong on our side. Please try again.';

  if (err instanceof HttpError) ({ status, message } = err);
  else if (err.code === 'P2025') [status, message] = [404, 'Ticket not found'];
  else if (err.type === 'entity.parse.failed') [status, message] = [400, 'Request body is not valid JSON'];
  else if (err.type === 'entity.too.large') [status, message] = [413, 'Request body is too large'];
  else console.error(err);

  res.status(status).json({ success: false, message, ...(err.errors && { errors: err.errors }) });
}
