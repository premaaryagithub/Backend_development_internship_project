// src/middlewares/auth.js
// Authentication & authorization middleware
// authenticate → verifies JWT, attaches user to req
// authorize   → checks role-based access

const { verifyAccessToken } = require('../utils/jwt');
const { errorResponse } = require('../utils/apiResponse');
const prisma = require('../config/database');
const logger = require('../utils/logger');

/**
 * authenticate
 * Extracts JWT from Authorization header, verifies it,
 * fetches user from DB, attaches to req.user
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. No token provided.', 401);
    }

    const token = authHeader.split(' ')[1];

    // Verify signature and expiry
    const decoded = verifyAccessToken(token);

    // Fetch fresh user from DB — ensures token from deleted/banned users is rejected
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return errorResponse(res, 'User associated with this token no longer exists.', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    logger.warn(`Auth failed: ${error.message}`, { ip: req.ip });

    if (error.name === 'TokenExpiredError') {
      return errorResponse(res, 'Token expired. Please refresh your token.', 401);
    }
    if (error.name === 'JsonWebTokenError') {
      return errorResponse(res, 'Invalid token.', 401);
    }

    return errorResponse(res, 'Authentication failed.', 401);
  }
};

/**
 * authorize(...roles)
 * Must be used AFTER authenticate
 * Usage: router.delete('/', authenticate, authorize('ADMIN'), controller)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Not authenticated.', 401);
    }

    if (!roles.includes(req.user.role)) {
      logger.warn(`Forbidden: ${req.user.email} tried to access ${req.path} (requires ${roles})`);
      return errorResponse(
        res,
        'You do not have permission to perform this action.',
        403
      );
    }

    next();
  };
};

module.exports = { authenticate, authorize };
