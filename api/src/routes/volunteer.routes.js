/**
 * Volunteer Routes
 */

const express = require('express');
const router = express.Router();

const volunteerController = require('../controllers/volunteer.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Get form options (areas of interest, availability options)
router.get('/options', asyncHandler(volunteerController.getFormOptions));

// Protected routes - require authentication
router.use(requireAuth);

/**
 * POST /api/volunteer/register
 * Register as a volunteer
 */
router.post('/register', asyncHandler(volunteerController.registerVolunteer));

/**
 * GET /api/volunteer/status
 * Get user's volunteer status
 */
router.get('/status', asyncHandler(volunteerController.getVolunteerStatus));

/**
 * PUT /api/volunteer/update
 * Update volunteer profile
 */
router.put('/update', asyncHandler(volunteerController.updateVolunteer));

/**
 * POST /api/volunteer/withdraw
 * Withdraw volunteer registration
 */
router.post('/withdraw', asyncHandler(volunteerController.withdrawVolunteer));

module.exports = router;
