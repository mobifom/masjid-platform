/**
 * Donations Routes
 */

const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const {
  getFormOptions,
  getMyDonations,
  registerPledge,
  cancelPledge,
} = require('../controllers/donations.controller');

// Get form options (banks, periods, NSIA bank details)
router.get('/options', asyncHandler(getFormOptions));

// Protected routes - require authentication
router.use(requireAuth);

// Get user's donation pledges
router.get('/my-pledges', asyncHandler(getMyDonations));

// Register a new donation pledge
router.post('/register', asyncHandler(registerPledge));

// Cancel a donation pledge
router.post('/:id/cancel', asyncHandler(cancelPledge));

module.exports = router;
