function apiNotFound(req, res, next) {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ message: `API route not found: ${req.originalUrl}` });
  }
  next();
}

function errorHandler(err, req, res, next) {
  console.error('[Error]', err.message);
  let status = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal server error';

  if (err.code === 11000) {
    status = 400;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    message = `A record with this ${fields.join(', ') || 'value'} already exists.`;
  }

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  }

  if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid resource ID.';
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400;
    message = 'Image size must be 5MB or smaller.';
  }

  res.status(status).json({ message });
}

module.exports = { apiNotFound, errorHandler };
