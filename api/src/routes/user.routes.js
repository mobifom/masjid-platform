/**
 * User Routes
 */

const express = require('express');
const router = express.Router();

const userController = require('../controllers/user.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/user/dashboard
 * Get user dashboard data
 */
router.get('/dashboard', requireAuth, asyncHandler(userController.getDashboard));

/**
 * GET /api/user/profile
 * Get user profile
 */
router.get('/profile', requireAuth, asyncHandler(userController.getProfile));

/**
 * PUT /api/user/profile
 * Update user profile
 */
router.put('/profile', requireAuth, asyncHandler(userController.updateProfile));

/**
 * PUT /api/user/password
 * Change password
 */
router.put('/password', requireAuth, asyncHandler(userController.changePassword));

module.exports = router;
