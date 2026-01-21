/**
 * Installments Routes
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/asyncHandler');
const { authenticate } = require('../middleware/auth');
const installmentsController = require('../controllers/installments.controller');

// Protected routes - require authentication
router.get('/my', authenticate, asyncHandler(installmentsController.getMyInstallments));
router.get('/:id', authenticate, asyncHandler(installmentsController.getInstallmentPlan));
router.get('/event/:eventId/options', authenticate, asyncHandler(installmentsController.getEventInstallmentOptions));
router.post('/', authenticate, asyncHandler(installmentsController.createInstallmentPlan));
router.post('/:id/cancel', authenticate, asyncHandler(installmentsController.cancelInstallmentPlan));

// Webhook route (no auth - verified via Stripe signature)
router.post('/webhook', express.raw({ type: 'application/json' }), asyncHandler(installmentsController.handleStripeWebhook));

module.exports = router;
