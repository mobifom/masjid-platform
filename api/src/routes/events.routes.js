/**
 * Events Routes
 */

const express = require('express');
const router = express.Router();

const eventsController = require('../controllers/events.controller');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/events
 * List upcoming events
 */
router.get('/', optionalAuth, asyncHandler(eventsController.listEvents));

/**
 * POST /api/events/admin/notify-activated
 * Send notifications when an event is activated/published
 * Called from Drupal when event status changes to active
 * NOTE: This route must be before /:id routes to avoid being captured
 */
router.post('/admin/notify-activated', requireAuth, asyncHandler(eventsController.notifyEventActivated));

/**
 * GET /api/events/:id
 * Get event details
 */
router.get('/:id', optionalAuth, asyncHandler(eventsController.getEvent));

/**
 * GET /api/events/:id/availability
 * Check event capacity/availability
 */
router.get('/:id/availability', asyncHandler(eventsController.checkAvailability));

/**
 * GET /api/events/:id/calculate-price
 * Calculate event price with discounts
 */
router.get('/:id/calculate-price', asyncHandler(eventsController.calculatePrice));

/**
 * POST /api/events/:id/register
 * Register for a free event
 */
router.post('/:id/register', requireAuth, asyncHandler(eventsController.registerForEvent));

/**
 * POST /api/events/:id/checkout
 * Create Stripe checkout session for paid event
 */
router.post('/:id/checkout', requireAuth, asyncHandler(eventsController.createCheckout));

module.exports = router;
