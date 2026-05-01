// src/services/admin.service.js
// Admin-only operations: user management, system stats

const prisma = require('../config/database');

/**
 * Get all users with task counts (admin only)
 */
const getAllUsers = async ({ page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;

  const [total, users] = await Promise.all([
    prisma.user.count(),
    prisma.user.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: { select: { tasks: true } },
      },
    }),
  ]);

  return {
    users,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Update user role (admin only)
 */
const updateUserRole = async (userId, role) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });
};

/**
 * System-wide stats for admin dashboard
 */
const getSystemStats = async () => {
  const [totalUsers, totalTasks, tasksByStatus, tasksByPriority, recentUsers] =
    await Promise.all([
      prisma.user.count(),
      prisma.task.count(),
      prisma.task.groupBy({ by: ['status'], _count: { status: true } }),
      prisma.task.groupBy({ by: ['priority'], _count: { priority: true } }),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, createdAt: true },
      }),
    ]);

  return {
    totalUsers,
    totalTasks,
    tasksByStatus: tasksByStatus.reduce((acc, i) => {
      acc[i.status] = i._count.status;
      return acc;
    }, {}),
    tasksByPriority: tasksByPriority.reduce((acc, i) => {
      acc[i.priority] = i._count.priority;
      return acc;
    }, {}),
    recentUsers,
  };
};

module.exports = { getAllUsers, updateUserRole, getSystemStats };
