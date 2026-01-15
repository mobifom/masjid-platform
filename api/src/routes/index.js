/**
 * API Routes Index
 * Aggregates all route modules
 */

const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth.routes');
const eventsRoutes = require('./events.routes');
const registrationsRoutes = require('./registrations.routes');
const prayerTimesRoutes = require('./prayerTimes.routes');
const donationsRoutes = require('./donations.routes');
const notificationsRoutes = require('./notifications.routes');
const userRoutes = require('./user.routes');
const ticketsRoutes = require('./tickets.routes');
const paymentsRoutes = require('./payments.routes');
const volunteerRoutes = require('./volunteer.routes');

// Mount routes
router.use('/auth', authRoutes);
router.use('/events', eventsRoutes);
router.use('/registrations', registrationsRoutes);
router.use('/prayer-times', prayerTimesRoutes);
router.use('/donations', donationsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/user', userRoutes);
router.use('/tickets', ticketsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/volunteer', volunteerRoutes);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    name: 'NSIA Mobile API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      events: '/api/events',
      registrations: '/api/registrations',
      prayerTimes: '/api/prayer-times',
      donations: '/api/donations',
      notifications: '/api/notifications',
      user: '/api/user',
      tickets: '/api/tickets',
      payments: '/api/payments',
    },
  });
});

module.exports = router;
