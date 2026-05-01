// src/controllers/admin.controller.js

const adminService = require('../services/admin.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * GET /api/v1/admin/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const result = await adminService.getAllUsers(req.query);
    return successResponse(res, result, 'Users fetched successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/v1/admin/users/:id/role
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await adminService.updateUserRole(req.params.id, role);
    return successResponse(res, user, 'User role updated successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/admin/stats
 */
const getStats = async (req, res, next) => {
  try {
    const stats = await adminService.getSystemStats();
    return successResponse(res, stats, 'Stats fetched successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, updateUserRole, getStats };
