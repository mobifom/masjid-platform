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
  createStripeCheckout,
  handleStripeWebhook,
  cancelDonation,
} = require('../controllers/donations.controller');

// Get form options (banks, frequencies, purposes, organization bank details)
router.get('/options', asyncHandler(getFormOptions));

// Stripe webhook (no auth - verified via Stripe signature)
router.post('/webhook', express.raw({ type: 'application/json' }), asyncHandler(handleStripeWebhook));

// Protected routes - require authentication
router.use(requireAuth);

// Get user's donations
router.get('/my', asyncHandler(getMyDonations));

// Register a donation pledge (offline/bank transfer)
router.post('/pledge', asyncHandler(registerPledge));

// Create Stripe checkout for online donation
router.post('/checkout', asyncHandler(createStripeCheckout));

// Cancel a donation
router.post('/:id/cancel', asyncHandler(cancelDonation));

module.exports = router;
