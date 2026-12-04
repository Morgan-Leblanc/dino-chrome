export const notFoundHandler = (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
};

export const errorHandler = (err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  const isServerError = status >= 500;

  if (isServerError) {
    console.error(err);
  }

  const message = isServerError && process.env.NODE_ENV === 'production'
    ? 'Erreur serveur'
    : err.message || 'Erreur serveur';

  res.status(status).json({
    error: message,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
};
