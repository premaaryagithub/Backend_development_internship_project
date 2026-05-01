// src/controllers/task.controller.js

const taskService = require('../services/task.service');
const { successResponse } = require('../utils/apiResponse');

/**
 * GET /api/v1/tasks
 * Returns paginated task list (filtered by ownership for non-admins)
 */
const getTasks = async (req, res, next) => {
  try {
    const result = await taskService.getTasks(req.user.id, req.user.role, req.query);
    return successResponse(res, result, 'Tasks fetched successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/tasks/:id
 */
const getTaskById = async (req, res, next) => {
  try {
    const task = await taskService.getTaskById(req.params.id, req.user.id, req.user.role);
    return successResponse(res, task, 'Task fetched successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/tasks
 */
const createTask = async (req, res, next) => {
  try {
    const task = await taskService.createTask(req.user.id, req.body);
    return successResponse(res, task, 'Task created successfully.', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/tasks/:id
 */
const updateTask = async (req, res, next) => {
  try {
    const task = await taskService.updateTask(
      req.params.id,
      req.user.id,
      req.user.role,
      req.body
    );
    return successResponse(res, task, 'Task updated successfully.');
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/v1/tasks/:id
 */
const deleteTask = async (req, res, next) => {
  try {
    const result = await taskService.deleteTask(req.params.id, req.user.id, req.user.role);
    return successResponse(res, result, 'Task deleted successfully.');
  } catch (error) {
    next(error);
  }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask };
