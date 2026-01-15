/**
 * Notifications Controller
 */

const { query, queryOne, insert, update } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const { Expo } = require('expo-server-sdk');
const {
  notifyNewEvent,
  notifyAnnouncement,
  notifyAllUsers,
  NOTIFICATION_TYPES,
} = require('../services/notification.service');
const {
  sendNewEventEmail,
  sendAnnouncementEmail,
} = require('../services/email.service');

const expo = new Expo();

/**
 * Get active notifications/banners
 */
async function getNotifications(req, res) {
  const now = Math.floor(Date.now() / 1000);

  const notifications = await query(`
    SELECT id, title, message, type, created
    FROM nsia_notification
    WHERE status = 1
      AND (display_from IS NULL OR display_from <= ?)
      AND (display_until IS NULL OR display_until >= ?)
    ORDER BY created DESC
  `, [now, now]);

  res.json({
    success: true,
    notifications,
  });
}

/**
 * Register push notification token
 */
async function registerPushToken(req, res) {
  const user = req.user;
  const { push_token, device_type, device_id } = req.body;

  if (!push_token) {
    throw ApiError.badRequest('Push token is required');
  }

  if (!Expo.isExpoPushToken(push_token)) {
    throw ApiError.badRequest('Invalid Expo push token');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  // Insert or update push token
  await query(`
    INSERT INTO nsia_mobile_push_tokens
    (uid, push_token, device_type, device_id, is_active, created, updated)
    VALUES (?, ?, ?, ?, 1, ?, ?)
    ON DUPLICATE KEY UPDATE
      uid = VALUES(uid),
      device_type = VALUES(device_type),
      device_id = VALUES(device_id),
      is_active = 1,
      updated = VALUES(updated)
  `, [user.uid, push_token, device_type || 'unknown', device_id || null, timestamp, timestamp]);

  res.json({
    success: true,
    message: 'Push token registered successfully',
  });
}

/**
 * Remove push notification token
 */
async function removePushToken(req, res) {
  const { token } = req.params;
  const user = req.user;

  await update(`
    UPDATE nsia_mobile_push_tokens
    SET is_active = 0, updated = UNIX_TIMESTAMP()
    WHERE push_token = ? AND uid = ?
  `, [token, user.uid]);

  res.json({
    success: true,
    message: 'Push token removed successfully',
  });
}

/**
 * Remove push notification token from body
 */
async function removePushTokenFromBody(req, res) {
  const { push_token } = req.body;
  const user = req.user;

  if (!push_token) {
    throw ApiError.badRequest('Push token is required');
  }

  await update(`
    UPDATE nsia_mobile_push_tokens
    SET is_active = 0, updated = UNIX_TIMESTAMP()
    WHERE push_token = ? AND uid = ?
  `, [push_token, user.uid]);

  res.json({
    success: true,
    message: 'Push token removed successfully',
  });
}

/**
 * Get notification preferences
 */
async function getPreferences(req, res) {
  const user = req.user;

  const preferences = await queryOne(`
    SELECT
      events_enabled,
      prayer_enabled,
      announcements_enabled
    FROM nsia_notification_preferences
    WHERE uid = ?
  `, [user.uid]);

  // Return default preferences if none set
  const defaultPrefs = {
    events_enabled: true,
    prayer_enabled: true,
    announcements_enabled: true,
  };

  res.json({
    success: true,
    preferences: preferences || defaultPrefs,
  });
}

/**
 * Update notification preferences
 */
async function updatePreferences(req, res) {
  const user = req.user;
  const { events_enabled, prayer_enabled, announcements_enabled } = req.body;

  const timestamp = Math.floor(Date.now() / 1000);

  await query(`
    INSERT INTO nsia_notification_preferences
    (uid, events_enabled, prayer_enabled, announcements_enabled, created, updated)
    VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      events_enabled = VALUES(events_enabled),
      prayer_enabled = VALUES(prayer_enabled),
      announcements_enabled = VALUES(announcements_enabled),
      updated = VALUES(updated)
  `, [
    user.uid,
    events_enabled ? 1 : 0,
    prayer_enabled ? 1 : 0,
    announcements_enabled ? 1 : 0,
    timestamp,
    timestamp,
  ]);

  res.json({
    success: true,
    message: 'Preferences updated successfully',
  });
}

/**
 * Send push notification (internal use)
 */
async function sendPushNotification(pushTokens, title, body, data = {}) {
  const messages = [];

  for (const pushToken of pushTokens) {
    if (!Expo.isExpoPushToken(pushToken)) {
      console.error(`Invalid push token: ${pushToken}`);
      continue;
    }

    messages.push({
      to: pushToken,
      sound: 'default',
      title,
      body,
      data,
    });
  }

  const chunks = expo.chunkPushNotifications(messages);
  const tickets = [];

  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  return tickets;
}

/**
 * Send announcement to all users (Admin only)
 */
async function sendAnnouncementNotification(req, res) {
  const { title, message, save_to_db, send_email } = req.body;

  if (!title || !message) {
    throw ApiError.badRequest('Title and message are required');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  // Optionally save announcement to database
  let announcementId = null;
  if (save_to_db) {
    announcementId = await insert(`
      INSERT INTO nsia_notification (title, message, type, status, created, updated)
      VALUES (?, ?, 'announcement', 1, ?, ?)
    `, [title, message, timestamp, timestamp]);
  }

  // Send push notification
  const result = await notifyAnnouncement({
    id: announcementId,
    title,
    message,
  });

  // Send email notifications if requested (default: true)
  let emailsSent = 0;
  let emailsFailed = 0;
  if (send_email !== false) {
    try {
      // Get users with announcement notifications enabled
      const users = await query(`
        SELECT DISTINCT u.mail as email, u.name as username
        FROM users_field_data u
        LEFT JOIN nsia_notification_preferences np ON u.uid = np.uid
        WHERE u.status = 1
          AND u.mail IS NOT NULL
          AND u.mail != ''
          AND (np.announcements_enabled = 1 OR np.announcements_enabled IS NULL)
      `);

      for (const user of users) {
        try {
          await sendAnnouncementEmail({
            email: user.email,
            username: user.username,
            announcement: { title, message },
          });
          emailsSent++;
        } catch (err) {
          console.error(`Failed to send email to ${user.email}:`, err.message);
          emailsFailed++;
        }
      }
    } catch (err) {
      console.error('Error sending announcement emails:', err.message);
    }
  }

  // Log the notification
  await insert(`
    INSERT INTO nsia_notification_log
    (notification_type, reference_type, reference_id, title, body, recipients_count, sent_count, failed_count, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['announcement', announcementId ? 'notification' : null, announcementId, title, message, result.sent + result.failed, result.sent, result.failed, timestamp]);

  res.json({
    success: true,
    message: 'Announcement sent successfully',
    stats: {
      push: { sent: result.sent, failed: result.failed },
      email: { sent: emailsSent, failed: emailsFailed },
    },
  });
}

/**
 * Send event notification to all users (Admin only)
 */
async function sendEventNotification(req, res) {
  const { event_id, event_title, event_date, event_location, event_description, send_email } = req.body;

  if (!event_id || !event_title) {
    throw ApiError.badRequest('Event ID and title are required');
  }

  // Send push notification
  const result = await notifyNewEvent({
    id: event_id,
    title: event_title,
  });

  const timestamp = Math.floor(Date.now() / 1000);

  // Send email notifications if requested (default: true)
  let emailsSent = 0;
  let emailsFailed = 0;
  if (send_email !== false) {
    try {
      // Get users with event notifications enabled
      const users = await query(`
        SELECT DISTINCT u.mail as email, u.name as username
        FROM users_field_data u
        LEFT JOIN nsia_notification_preferences np ON u.uid = np.uid
        WHERE u.status = 1
          AND u.mail IS NOT NULL
          AND u.mail != ''
          AND (np.events_enabled = 1 OR np.events_enabled IS NULL)
      `);

      for (const user of users) {
        try {
          await sendNewEventEmail({
            email: user.email,
            username: user.username,
            event: {
              id: event_id,
              title: event_title,
              date: event_date,
              location: event_location,
              description: event_description,
            },
          });
          emailsSent++;
        } catch (err) {
          console.error(`Failed to send event email to ${user.email}:`, err.message);
          emailsFailed++;
        }
      }
    } catch (err) {
      console.error('Error sending event notification emails:', err.message);
    }
  }

  // Log the notification
  await insert(`
    INSERT INTO nsia_notification_log
    (notification_type, reference_type, reference_id, title, body, recipients_count, sent_count, failed_count, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, ['event', 'event', event_id, 'New Event', event_title, result.sent + result.failed, result.sent, result.failed, timestamp]);

  res.json({
    success: true,
    message: 'Event notification sent successfully',
    stats: {
      push: { sent: result.sent, failed: result.failed },
      email: { sent: emailsSent, failed: emailsFailed },
    },
  });
}

/**
 * Get notification statistics (Admin only)
 */
async function getNotificationStats(req, res) {
  // Get total push tokens
  const tokenCount = await queryOne(`
    SELECT COUNT(*) as total, SUM(is_active) as active
    FROM nsia_mobile_push_tokens
  `);

  // Get notification log summary
  const logSummary = await query(`
    SELECT
      notification_type,
      COUNT(*) as count,
      SUM(sent_count) as total_sent,
      SUM(failed_count) as total_failed
    FROM nsia_notification_log
    WHERE created > UNIX_TIMESTAMP() - 86400 * 30
    GROUP BY notification_type
  `);

  // Get recent notifications
  const recentNotifications = await query(`
    SELECT notification_type, title, sent_count, failed_count, created
    FROM nsia_notification_log
    ORDER BY created DESC
    LIMIT 10
  `);

  res.json({
    success: true,
    stats: {
      push_tokens: {
        total: tokenCount.total,
        active: tokenCount.active,
      },
      last_30_days: logSummary,
      recent_notifications: recentNotifications.map(n => ({
        ...n,
        created_date: new Date(n.created * 1000).toISOString(),
      })),
    },
  });
}

module.exports = {
  getNotifications,
  registerPushToken,
  removePushToken,
  removePushTokenFromBody,
  getPreferences,
  updatePreferences,
  sendPushNotification,
  sendAnnouncementNotification,
  sendEventNotification,
  getNotificationStats,
};
