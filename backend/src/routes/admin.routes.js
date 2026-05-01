// src/routes/admin.routes.js

const express = require('express');
const router = express.Router();
const Joi = require('joi');

const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');

// All admin routes: must be authenticated AND have ADMIN role
router.use(authenticate, authorize('ADMIN'));

router.get('/users', adminController.getAllUsers);
router.get('/stats', adminController.getStats);

router.patch(
  '/users/:id/role',
  validate(Joi.object({ role: Joi.string().valid('USER', 'ADMIN').required() })),
  adminController.updateUserRole
);

module.exports = router;
