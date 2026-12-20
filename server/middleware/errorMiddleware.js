const mongoose = require('mongoose');

/**
 * Blocks API routes that need MongoDB when the database is not connected,
 * returning HTTP 503 instead of hanging or throwing opaque timeouts.
 */
const requireDBConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: 'Database is currently unavailable. Please try again shortly.',
    });
  }
  return next();
};

/**
 * Validates that req.params.id is a genuine 24-character MongoDB ObjectId.
 * Rejects malformed IDs early with HTTP 400.
 */
const validateObjectId = (req, res, next) => {
  const { id } = req.params;
  const isValid =
    mongoose.Types.ObjectId.isValid(id) &&
    new mongoose.Types.ObjectId(id).toString() === id;

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: 'Invalid note ID format.',
    });
  }
  return next();
};

/**
 * Catch-all middleware for unmatched API routes.
 */
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralized error-handling middleware.
 * Translates Mongoose, JSON parsing, and unexpected errors into consistent JSON.
 * Never exposes internal stack traces when NODE_ENV === 'production'.
 */
const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let errors = null;

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => e.message);
  }
  // Mongoose invalid ObjectId cast error
  else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier.';
  }
  // Malformed JSON request body from express.json()
  else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON in request body.';
  }
  // Request body exceeds express.json({ limit })
  else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload is too large.';
  }

  const response = {
    success: false,
    message:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'An unexpected server error occurred.'
        : message,
  };

  if (errors) response.errors = errors;
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    response.stack = err.stack;
  }

  if (statusCode === 500) {
    console.error('[Error]', err);
  }

  res.status(statusCode).json(response);
};

module.exports = {
  requireDBConnection,
  validateObjectId,
  notFound,
  errorHandler,
};
