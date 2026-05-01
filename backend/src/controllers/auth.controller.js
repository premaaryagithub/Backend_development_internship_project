// src/controllers/auth.controller.js
// Thin controllers: parse request, call service, send response
// No business logic here — controllers are just HTTP adapters

const authService = require('../services/auth.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * POST /api/v1/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const result = await authService.register({ name, email, password });

    return successResponse(res, result, 'Registration successful.', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login({ email, password });

    return successResponse(res, result, 'Login successful.');
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/auth/refresh
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshAccessToken(refreshToken);

    return successResponse(res, result, 'Token refreshed successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/auth/me
 * Protected route — req.user populated by authenticate middleware
 */
const getProfile = async (req, res, next) => {
  try {
    const profile = await authService.getProfile(req.user.id);
    return successResponse(res, profile, 'Profile fetched successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, refreshToken, getProfile };
