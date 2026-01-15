/**
 * Volunteer Routes
 */

const express = require('express');
const router = express.Router();

const volunteerController = require('../controllers/volunteer.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * POST /api/volunteer/register
 * Register as a volunteer
 */
router.post('/register', requireAuth, asyncHandler(volunteerController.registerVolunteer));

/**
 * GET /api/volunteer/status
 * Get user's volunteer status
 */
router.get('/status', requireAuth, asyncHandler(volunteerController.getVolunteerStatus));

module.exports = router;
