/**
 * Prayer Times Routes
 */

const express = require('express');
const router = express.Router();

const prayerTimesController = require('../controllers/prayerTimes.controller');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/prayer-times
 * Get today's prayer times
 */
router.get('/', asyncHandler(prayerTimesController.getTodayPrayerTimes));

/**
 * GET /api/prayer-times/week
 * Get this week's prayer times
 */
router.get('/week', asyncHandler(prayerTimesController.getWeekPrayerTimes));

/**
 * GET /api/prayer-times/next
 * Get next upcoming prayer
 */
router.get('/next', asyncHandler(prayerTimesController.getNextPrayer));

/**
 * GET /api/prayer-times/preferences
 * Get user's notification preferences
 */
router.get('/preferences', requireAuth, asyncHandler(prayerTimesController.getPreferences));

/**
 * POST /api/prayer-times/preferences
 * Save user's notification preferences
 */
router.post('/preferences', requireAuth, asyncHandler(prayerTimesController.savePreferences));

/**
 * POST /api/prayer-times/refresh
 * Force refresh prayer times from API (clears cache)
 */
router.post('/refresh', asyncHandler(prayerTimesController.refreshPrayerTimes));

module.exports = router;
