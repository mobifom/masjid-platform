/**
 * Notifications Routes
 */

const express = require('express');
const router = express.Router();

const notificationsController = require('../controllers/notifications.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/notifications
 * Get active notifications/banners
 */
router.get('/', asyncHandler(notificationsController.getNotifications));

/**
 * POST /api/notifications/push-tokens
 * Register push notification token
 */
router.post('/push-tokens', requireAuth, asyncHandler(notificationsController.registerPushToken));

/**
 * DELETE /api/notifications/push-tokens/:token
 * Remove push notification token (legacy - with token in URL)
 */
router.delete('/push-tokens/:token', requireAuth, asyncHandler(notificationsController.removePushToken));

/**
 * DELETE /api/notifications/push-tokens
 * Remove push notification token (with token in body)
 */
router.delete('/push-tokens', requireAuth, asyncHandler(notificationsController.removePushTokenFromBody));

/**
 * GET /api/notifications/preferences
 * Get notification preferences
 */
router.get('/preferences', requireAuth, asyncHandler(notificationsController.getPreferences));

/**
 * PUT /api/notifications/preferences
 * Update notification preferences
 */
router.put('/preferences', requireAuth, asyncHandler(notificationsController.updatePreferences));

/**
 * POST /api/notifications/admin/announcement
 * Send announcement to all users (Admin only)
 */
router.post('/admin/announcement', requireAuth, asyncHandler(notificationsController.sendAnnouncementNotification));

/**
 * POST /api/notifications/admin/event
 * Send event notification to all users (Admin only)
 */
router.post('/admin/event', requireAuth, asyncHandler(notificationsController.sendEventNotification));

/**
 * GET /api/notifications/admin/stats
 * Get notification statistics (Admin only)
 */
router.get('/admin/stats', requireAuth, asyncHandler(notificationsController.getNotificationStats));

module.exports = router;
