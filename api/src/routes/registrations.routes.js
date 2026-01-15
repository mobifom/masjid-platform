/**
 * Registrations Routes
 */

const express = require('express');
const router = express.Router();

const registrationsController = require('../controllers/registrations.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/registrations
 * Get user's event registrations
 */
router.get('/', requireAuth, asyncHandler(registrationsController.getUserRegistrations));

/**
 * GET /api/registrations/:id
 * Get registration details
 */
router.get('/:id', requireAuth, asyncHandler(registrationsController.getRegistration));

module.exports = router;
