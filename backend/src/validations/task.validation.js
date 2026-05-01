// src/validations/task.validation.js

const Joi = require('joi');

const createTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required().messages({
    'string.min': 'Title cannot be empty',
    'string.max': 'Title must be at most 200 characters',
    'any.required': 'Title is required',
  }),

  description: Joi.string().trim().max(2000).allow('', null).optional(),

  status: Joi.string()
    .valid('TODO', 'IN_PROGRESS', 'DONE')
    .default('TODO')
    .optional(),

  priority: Joi.string()
    .valid('LOW', 'MEDIUM', 'HIGH')
    .default('MEDIUM')
    .optional(),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).optional(),
  description: Joi.string().trim().max(2000).allow('', null).optional(),
  status: Joi.string().valid('TODO', 'IN_PROGRESS', 'DONE').optional(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').optional(),
}).min(1); // At least one field must be provided

const taskQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  status: Joi.string().valid('TODO', 'IN_PROGRESS', 'DONE').optional(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').optional(),
  search: Joi.string().trim().max(100).optional(),
  sortBy: Joi.string().valid('createdAt', 'updatedAt', 'title', 'priority').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
});

module.exports = { createTaskSchema, updateTaskSchema, taskQuerySchema };
