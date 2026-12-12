const errorHandler = (err, req, res, next) => {
  // Determine status code
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  // Mongoose CastError → invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ticket ID';
  }

  // In production: never leak stack traces
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && err.stack) {
    message = err.message || 'An unexpected server error occurred';
  }

  res.status(statusCode).json({ message });
};

module.exports = errorHandler;