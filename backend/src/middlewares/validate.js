// src/middlewares/validate.js
// Generic validation middleware factory — wraps any Joi schema

const { errorResponse } = require('../utils/apiResponse');

/**
 * Validate request body against a Joi schema
 * Strips unknown fields (abortEarly: false shows ALL errors at once)
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,   // collect all errors, not just first
      stripUnknown: true,  // remove fields not in schema (security)
      convert: true,       // coerce types (e.g., string "1" → number 1)
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      return errorResponse(res, 'Validation failed', 400, errors);
    }

    // Replace req[source] with validated + sanitized value
    req[source] = value;
    next();
  };
};

module.exports = validate;
