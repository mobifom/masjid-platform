/**
 * Tickets Routes
 */

const express = require('express');
const router = express.Router();

const ticketsController = require('../controllers/tickets.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/tickets/:id
 * Get ticket details with QR code
 */
router.get('/:id', requireAuth, asyncHandler(ticketsController.getTicket));

/**
 * GET /api/tickets/:id/qr
 * Get QR code image for ticket
 */
router.get('/:id/qr', requireAuth, asyncHandler(ticketsController.getTicketQR));

/**
 * POST /api/tickets/:id/verify
 * Verify ticket (for check-in)
 */
router.post('/:id/verify', requireAuth, asyncHandler(ticketsController.verifyTicket));

module.exports = router;
