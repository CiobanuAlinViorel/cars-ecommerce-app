// Centralised error-handling middleware. Any thrown/next(err) error ends up here
// and gets a consistent { success: false, message } JSON shape with a 500 status.
export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : err.message,
  });
}
