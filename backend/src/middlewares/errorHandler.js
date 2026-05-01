// src/middlewares/errorHandler.js
// Centralized error handler — catches everything that falls through routes
// Differentiates between operational errors and programmer bugs

const logger = require('../utils/logger');

/**
 * 404 handler — attach to end of route stack
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

/**
 * Global error handler — must have 4 params (err, req, res, next) for Express to recognize it
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Prisma-specific errors
  if (err.code === 'P2002') {
    // Unique constraint violation
    statusCode = 409;
    const field = err.meta?.target?.[0] || 'field';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists.`;
  } else if (err.code === 'P2025') {
    // Record not found
    statusCode = 404;
    message = 'Resource not found.';
  } else if (err.code === 'P2003') {
    // Foreign key constraint
    statusCode = 400;
    message = 'Related resource not found.';
  }

  // Log server errors with stack trace
  if (statusCode >= 500) {
    logger.error(`${statusCode} - ${message}`, {
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
    });
  } else {
    logger.warn(`${statusCode} - ${message}`, {
      url: req.originalUrl,
      method: req.method,
    });
  }

  res.status(statusCode).json({
    success: false,
    message,
    // Only expose stack in development
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
