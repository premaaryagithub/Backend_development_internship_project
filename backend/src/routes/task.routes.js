// src/routes/task.routes.js

const express = require('express');
const router = express.Router();

const taskController = require('../controllers/task.controller');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  createTaskSchema,
  updateTaskSchema,
  taskQuerySchema,
} = require('../validations/task.validation');

// All task routes require authentication
router.use(authenticate);

router
  .route('/')
  .get(validate(taskQuerySchema, 'query'), taskController.getTasks)
  .post(validate(createTaskSchema), taskController.createTask);

router
  .route('/:id')
  .get(taskController.getTaskById)
  .put(validate(updateTaskSchema), taskController.updateTask)
  .delete(taskController.deleteTask);

module.exports = router;
