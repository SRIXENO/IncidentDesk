const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || undefined;

  // Handle Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${duplicateField} already exists`;
  }

  // Handle Mongoose CastError (fallback behind Zod ObjectId validation)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  if (statusCode === 500 && env.NODE_ENV === 'production') {
    message = 'Internal server error';
  }

  if (statusCode === 500 && env.NODE_ENV !== 'test') {
    console.error(`[Server Error][${req.id || 'no-req-id'}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(req.id ? { requestId: req.id } : {}),
    ...(details ? { details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
