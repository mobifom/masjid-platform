/**
 * Expo Push Notifications Configuration
 */

const { Expo } = require('expo-server-sdk');

// Create a new Expo SDK client
const expo = new Expo({
  accessToken: process.env.EXPO_ACCESS_TOKEN,
  useFcmV1: true, // Use FCM v1 for Android
});

/**
 * Validate if a push token is a valid Expo push token
 */
function isValidPushToken(token) {
  return Expo.isExpoPushToken(token);
}

/**
 * Send push notifications to multiple tokens
 * @param {Array} messages - Array of message objects with { to, title, body, data }
 */
async function sendPushNotifications(messages) {
  // Filter out invalid tokens
  const validMessages = messages.filter(message => {
    if (!isValidPushToken(message.to)) {
      console.warn(`Invalid push token: ${message.to}`);
      return false;
    }
    return true;
  });

  if (validMessages.length === 0) {
    return { sent: 0, failed: 0, errors: [] };
  }

  // Format messages for Expo
  const formattedMessages = validMessages.map(msg => ({
    to: msg.to,
    sound: msg.sound || 'default',
    title: msg.title,
    body: msg.body,
    data: msg.data || {},
    priority: msg.priority || 'high',
    channelId: msg.channelId || 'default',
  }));

  // Chunk messages for batch sending
  const chunks = expo.chunkPushNotifications(formattedMessages);
  const tickets = [];
  const errors = [];

  // Send each chunk
  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (error) {
      console.error('Error sending push notification chunk:', error);
      errors.push(error.message);
    }
  }

  // Count successes and failures
  const sent = tickets.filter(t => t.status === 'ok').length;
  const failed = tickets.filter(t => t.status === 'error').length;

  // Log errors
  tickets.forEach((ticket, index) => {
    if (ticket.status === 'error') {
      console.error(`Push notification failed for token ${formattedMessages[index]?.to}:`, ticket.message);
      errors.push(ticket.message);
    }
  });

  return { sent, failed, errors, tickets };
}

/**
 * Send a single push notification
 */
async function sendPushNotification(token, title, body, data = {}) {
  return sendPushNotifications([{ to: token, title, body, data }]);
}

/**
 * Get push notification receipts for tickets
 * Use this to check delivery status of sent notifications
 */
async function getPushNotificationReceipts(ticketIds) {
  const receiptIdChunks = expo.chunkPushNotificationReceiptIds(ticketIds);
  const receipts = [];

  for (const chunk of receiptIdChunks) {
    try {
      const receiptChunk = await expo.getPushNotificationReceiptsAsync(chunk);
      receipts.push(...Object.entries(receiptChunk));
    } catch (error) {
      console.error('Error getting push notification receipts:', error);
    }
  }

  return receipts;
}

module.exports = {
  expo,
  isValidPushToken,
  sendPushNotifications,
  sendPushNotification,
  getPushNotificationReceipts,
};
