// src/services/task.service.js
// Task CRUD business logic with ownership checks and pagination

const prisma = require('../config/database');
const logger = require('../utils/logger');

/**
 * Build a Prisma WHERE clause
 * Admins see all tasks; users see only their own
 */
const buildWhereClause = (userId, role, filters = {}) => {
  const where = {};

  // Ownership: non-admins can only access their own tasks
  if (role !== 'ADMIN') {
    where.userId = userId;
  }

  if (filters.status) where.status = filters.status;
  if (filters.priority) where.priority = filters.priority;

  // Full-text search on title and description
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { description: { contains: filters.search, mode: 'insensitive' } },
    ];
  }

  return where;
};

/**
 * Get paginated list of tasks
 */
const getTasks = async (userId, role, query) => {
  const {
    page = 1,
    limit = 10,
    status,
    priority,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const skip = (page - 1) * limit;
  const where = buildWhereClause(userId, role, { status, priority, search });

  // Run count + data fetch in parallel for performance
  const [total, tasks] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
  ]);

  return {
    tasks,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
};

/**
 * Get single task by ID with ownership check
 */
const getTaskById = async (taskId, userId, role) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  if (!task) {
    const err = new Error('Task not found.');
    err.statusCode = 404;
    throw err;
  }

  // Ownership check — admins bypass this
  if (role !== 'ADMIN' && task.userId !== userId) {
    const err = new Error('You do not have access to this task.');
    err.statusCode = 403;
    throw err;
  }

  return task;
};

/**
 * Create a new task
 */
const createTask = async (userId, data) => {
  const task = await prisma.task.create({
    data: {
      ...data,
      userId,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  logger.info(`Task created: ${task.id} by user ${userId}`);
  return task;
};

/**
 * Update a task with ownership check
 */
const updateTask = async (taskId, userId, role, data) => {
  // First verify exists and check ownership
  await getTaskById(taskId, userId, role);

  const task = await prisma.task.update({
    where: { id: taskId },
    data,
    include: {
      user: { select: { id: true, name: true, email: true } },
    },
  });

  logger.info(`Task updated: ${taskId} by user ${userId}`);
  return task;
};

/**
 * Delete a task with ownership check
 */
const deleteTask = async (taskId, userId, role) => {
  // First verify exists and check ownership
  await getTaskById(taskId, userId, role);

  await prisma.task.delete({ where: { id: taskId } });

  logger.info(`Task deleted: ${taskId} by user ${userId}`);
  return { id: taskId };
};

/**
 * Admin-only: get all tasks across all users with stats
 */
const getAllTasksAdmin = async (query) => {
  const { page = 1, limit = 20 } = query;
  const skip = (page - 1) * limit;

  const [total, tasks, statusStats] = await Promise.all([
    prisma.task.count(),
    prisma.task.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    // Aggregate stats for dashboard
    prisma.task.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
  ]);

  const stats = statusStats.reduce((acc, item) => {
    acc[item.status] = item._count.status;
    return acc;
  }, {});

  return {
    tasks,
    stats,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getAllTasksAdmin,
};
