// src/services/auth.service.js
// Authentication business logic — all DB calls and token operations live here
// Controllers stay thin; all the heavy lifting is in services

const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const config = require('../config/app');
const logger = require('../utils/logger');

/**
 * Register a new user
 * Returns user (without password) + token pair
 */
const register = async ({ name, email, password }) => {
  // Check duplicate email
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    const err = new Error('Email already registered.');
    err.statusCode = 409;
    throw err;
  }

  // Hash password — bcrypt with configurable rounds (default 12)
  const hashedPassword = await bcrypt.hash(password, config.bcrypt.rounds);

  // Create user
  const user = await prisma.user.create({
    data: { name, email, password: hashedPassword },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });

  const tokens = generateTokenPair(user);
  logger.info(`New user registered: ${email}`);

  return { user, ...tokens };
};

/**
 * Login with email + password
 * Returns user + token pair
 */
const login = async ({ email, password }) => {
  // Fetch user (include password for comparison)
  const user = await prisma.user.findUnique({ where: { email } });

  // Use constant-time comparison to prevent user enumeration via timing attacks
  if (!user) {
    await bcrypt.compare(password, '$2a$12$invalidhashtopreventtimingattacks');
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  // Omit password from response
  const { password: _, ...safeUser } = user;
  const tokens = generateTokenPair(safeUser);

  logger.info(`User logged in: ${email}`);
  return { user: safeUser, ...tokens };
};

/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async (refreshToken) => {
  try {
    const decoded = verifyRefreshToken(refreshToken);

    // Verify user still exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      const err = new Error('User no longer exists.');
      err.statusCode = 401;
      throw err;
    }

    const tokens = generateTokenPair(user);
    return { user, ...tokens };
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
      error.message = 'Invalid or expired refresh token.';
    }
    throw error;
  }
};

/**
 * Get current authenticated user's profile
 */
const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: { tasks: true } },
    },
  });

  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  return user;
};

module.exports = { register, login, refreshAccessToken, getProfile };
