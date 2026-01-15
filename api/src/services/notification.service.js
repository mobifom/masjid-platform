/**
 * Notification Service
 * Handles sending push notifications for events, announcements, and reminders
 */

const { query } = require('../config/database');
const { sendPushNotifications, isValidPushToken } = require('../config/pushNotifications');

/**
 * Notification types
 */
const NOTIFICATION_TYPES = {
  EVENT: 'event',
  ANNOUNCEMENT: 'announcement',
  REMINDER: 'reminder',
  GENERAL: 'general',
};

/**
 * Notification channels (for Android)
 */
const CHANNELS = {
  EVENTS: 'events',
  ANNOUNCEMENTS: 'announcements',
  REMINDERS: 'reminders',
  GENERAL: 'general',
};

/**
 * Get all active push tokens
 * @param {Object} options - Filter options
 * @param {boolean} options.eventsEnabled - Only users with events notifications enabled
 * @param {boolean} options.announcementsEnabled - Only users with announcements notifications enabled
 * @param {Array} options.userIds - Specific user IDs to notify
 */
async function getActivePushTokens(options = {}) {
  let sql = `
    SELECT DISTINCT pt.push_token, pt.uid
    FROM nsia_mobile_push_tokens pt
    LEFT JOIN nsia_notification_preferences np ON pt.uid = np.uid
    WHERE pt.is_active = 1
  `;
  const params = [];

  // Filter by notification preferences
  if (options.eventsEnabled) {
    sql += ` AND (np.events_enabled = 1 OR np.events_enabled IS NULL)`;
  }
  if (options.announcementsEnabled) {
    sql += ` AND (np.announcements_enabled = 1 OR np.announcements_enabled IS NULL)`;
  }
  if (options.prayerEnabled) {
    sql += ` AND (np.prayer_enabled = 1 OR np.prayer_enabled IS NULL)`;
  }

  // Filter by specific user IDs
  if (options.userIds && options.userIds.length > 0) {
    sql += ` AND pt.uid IN (${options.userIds.map(() => '?').join(',')})`;
    params.push(...options.userIds);
  }

  const results = await query(sql, params);
  return results.map(r => r.push_token).filter(token => isValidPushToken(token));
}

/**
 * Get push tokens for specific users
 * @param {Array} userIds - User IDs to get tokens for
 */
async function getUserPushTokens(userIds) {
  if (!userIds || userIds.length === 0) return [];

  const results = await query(`
    SELECT DISTINCT push_token
    FROM nsia_mobile_push_tokens
    WHERE uid IN (${userIds.map(() => '?').join(',')})
      AND is_active = 1
  `, userIds);

  return results.map(r => r.push_token).filter(token => isValidPushToken(token));
}

/**
 * Send notification for a new event
 * @param {Object} event - Event data
 */
async function notifyNewEvent(event) {
  const tokens = await getActivePushTokens({ eventsEnabled: true });

  if (tokens.length === 0) {
    console.log('No active push tokens for event notification');
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title: 'New Event',
    body: event.title,
    data: {
      type: NOTIFICATION_TYPES.EVENT,
      eventId: event.id.toString(),
      title: event.title,
    },
    channelId: CHANNELS.EVENTS,
  }));

  const result = await sendPushNotifications(messages);
  console.log(`Event notification sent: ${result.sent} successful, ${result.failed} failed`);
  return result;
}

/**
 * Send notification for an event reminder
 * @param {Object} event - Event data
 * @param {Array} userIds - User IDs to notify (registered attendees)
 * @param {string} reminderType - Type of reminder (e.g., '24h', '1h', 'starting')
 */
async function notifyEventReminder(event, userIds, reminderType = '24h') {
  const tokens = await getUserPushTokens(userIds);

  if (tokens.length === 0) {
    console.log('No active push tokens for event reminder');
    return { sent: 0, failed: 0 };
  }

  let body;
  switch (reminderType) {
    case '24h':
      body = `${event.title} is tomorrow!`;
      break;
    case '1h':
      body = `${event.title} starts in 1 hour`;
      break;
    case 'starting':
      body = `${event.title} is starting now`;
      break;
    default:
      body = `Reminder: ${event.title}`;
  }

  const messages = tokens.map(token => ({
    to: token,
    title: 'Event Reminder',
    body,
    data: {
      type: NOTIFICATION_TYPES.REMINDER,
      eventId: event.id.toString(),
      title: event.title,
    },
    channelId: CHANNELS.REMINDERS,
  }));

  const result = await sendPushNotifications(messages);
  console.log(`Event reminder sent: ${result.sent} successful, ${result.failed} failed`);
  return result;
}

/**
 * Send a general announcement to all users
 * @param {Object} announcement - Announcement data { title, message }
 */
async function notifyAnnouncement(announcement) {
  const tokens = await getActivePushTokens({ announcementsEnabled: true });

  if (tokens.length === 0) {
    console.log('No active push tokens for announcement');
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title: announcement.title,
    body: announcement.message,
    data: {
      type: NOTIFICATION_TYPES.ANNOUNCEMENT,
      id: announcement.id?.toString(),
      title: announcement.title,
    },
    channelId: CHANNELS.ANNOUNCEMENTS,
  }));

  const result = await sendPushNotifications(messages);
  console.log(`Announcement sent: ${result.sent} successful, ${result.failed} failed`);
  return result;
}

/**
 * Send registration confirmation notification
 * @param {number} userId - User ID
 * @param {Object} event - Event data
 * @param {Object} registration - Registration data
 */
async function notifyRegistrationConfirmation(userId, event, registration) {
  const tokens = await getUserPushTokens([userId]);

  if (tokens.length === 0) {
    console.log('No active push tokens for registration confirmation');
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title: 'Registration Confirmed',
    body: `You're registered for ${event.title}`,
    data: {
      type: NOTIFICATION_TYPES.EVENT,
      eventId: event.id.toString(),
      registrationId: registration.id?.toString(),
    },
    channelId: CHANNELS.EVENTS,
  }));

  const result = await sendPushNotifications(messages);
  return result;
}

/**
 * Send payment confirmation notification
 * @param {number} userId - User ID
 * @param {Object} event - Event data
 */
async function notifyPaymentConfirmation(userId, event) {
  const tokens = await getUserPushTokens([userId]);

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title: 'Payment Successful',
    body: `Your payment for ${event.title} has been confirmed`,
    data: {
      type: NOTIFICATION_TYPES.EVENT,
      eventId: event.id.toString(),
    },
    channelId: CHANNELS.EVENTS,
  }));

  return sendPushNotifications(messages);
}

/**
 * Send notification to specific users
 * @param {Array} userIds - User IDs to notify
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {Object} data - Additional data
 * @param {string} channel - Notification channel
 */
async function notifyUsers(userIds, title, body, data = {}, channel = CHANNELS.GENERAL) {
  const tokens = await getUserPushTokens(userIds);

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title,
    body,
    data: {
      type: NOTIFICATION_TYPES.GENERAL,
      ...data,
    },
    channelId: channel,
  }));

  return sendPushNotifications(messages);
}

/**
 * Send notification to all users
 * @param {string} title - Notification title
 * @param {string} body - Notification body
 * @param {Object} data - Additional data
 * @param {string} channel - Notification channel
 */
async function notifyAllUsers(title, body, data = {}, channel = CHANNELS.GENERAL) {
  const tokens = await getActivePushTokens();

  if (tokens.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const messages = tokens.map(token => ({
    to: token,
    title,
    body,
    data: {
      type: NOTIFICATION_TYPES.GENERAL,
      ...data,
    },
    channelId: channel,
  }));

  return sendPushNotifications(messages);
}

/**
 * Clean up invalid/expired push tokens
 */
async function cleanupInvalidTokens() {
  // Mark tokens that haven't been updated in 90 days as inactive
  const ninetyDaysAgo = Math.floor(Date.now() / 1000) - (90 * 24 * 60 * 60);

  const result = await query(`
    UPDATE nsia_mobile_push_tokens
    SET is_active = 0
    WHERE updated < ? AND is_active = 1
  `, [ninetyDaysAgo]);

  console.log(`Cleaned up ${result.affectedRows} inactive push tokens`);
  return result.affectedRows;
}

module.exports = {
  NOTIFICATION_TYPES,
  CHANNELS,
  getActivePushTokens,
  getUserPushTokens,
  notifyNewEvent,
  notifyEventReminder,
  notifyAnnouncement,
  notifyRegistrationConfirmation,
  notifyPaymentConfirmation,
  notifyUsers,
  notifyAllUsers,
  cleanupInvalidTokens,
};
