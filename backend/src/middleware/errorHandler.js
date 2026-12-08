import multer from 'multer';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded house photo must be 5 MB or smaller'
        : err.message;
    return res.status(400).json({ error: 'Upload Error', message });
  }

  // PostgreSQL unique violation
  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'Conflict',
      message: 'A house with this House No already exists',
    });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('Unhandled server error:', err);
  }

  return res.status(statusCode).json({
    error: err.name || 'Error',
    message: err.message || 'Internal Server Error',
    ...(err.details ? { details: err.details } : {}),
  });
}
