// src/utils/apiResponse.js
// Standardized response wrapper — ensures consistent JSON shape across all endpoints

/**
 * Success response
 * @param {object} res - Express response
 * @param {*} data - Payload to return
 * @param {string} message - Human-readable message
 * @param {number} statusCode - HTTP status (default 200)
 */
const successResponse = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Error response
 * @param {object} res - Express response
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status (default 400)
 * @param {*} errors - Validation errors or extra detail
 */
const errorResponse = (res, message = 'Error', statusCode = 400, errors = null) => {
  const body = {
    success: false,
    message,
  };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

module.exports = { successResponse, errorResponse };
