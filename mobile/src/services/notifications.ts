/**
 * Push Notification Service
 * Handles push notification registration, permissions, and handling
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { api } from './api';
import { STORAGE_KEYS, ORG_NAME } from '../constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Check if we're on a native platform (not web)
const isNativePlatform = Platform.OS === 'ios' || Platform.OS === 'android';

// Configure notification handler (only on native platforms)
if (isNativePlatform) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// Notification types
export type NotificationType = 'event' | 'announcement' | 'reminder' | 'general';

export interface NotificationData {
  type: NotificationType;
  id?: string;
  title?: string;
  eventId?: string;
  url?: string;
}

/**
 * Request notification permissions and get push token
 */
export async function registerForPushNotifications(): Promise<string | null> {
  // Push notifications are not supported on web
  if (!isNativePlatform) {
    console.log('Push notifications are not supported on web');
    return null;
  }

  // Check if running on physical device
  if (!Device.isDevice) {
    console.log('Push notifications require a physical device');
    return null;
  }

  try {
    // Check existing permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // Request permissions if not granted
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permissions not granted');
      return null;
    }

    // Get push token
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;

    // Skip if no valid project ID configured
    if (!projectId || projectId === 'your-project-id') {
      console.log('Push notifications: No valid EAS project ID configured. Skipping token registration.');
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId,
    });

    const pushToken = tokenData.data;

    // Store token locally
    await AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, pushToken);

    // Configure Android channel
    if (Platform.OS === 'android') {
      await setupAndroidChannels();
    }

    return pushToken;
  } catch (error) {
    console.error('Error registering for push notifications:', error);
    return null;
  }
}

/**
 * Setup Android notification channels
 */
async function setupAndroidChannels() {
  await Notifications.setNotificationChannelAsync('events', {
    name: 'Events',
    description: 'Notifications about new and upcoming events',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#1a5f2a',
  });

  await Notifications.setNotificationChannelAsync('announcements', {
    name: 'Announcements',
    description: `Important announcements from ${ORG_NAME}`,
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Reminders',
    description: 'Event and prayer reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync('general', {
    name: 'General',
    description: 'General notifications',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/**
 * Register push token with the server
 */
export async function registerPushTokenWithServer(pushToken: string): Promise<boolean> {
  try {
    const response = await api.registerPushToken(pushToken, Platform.OS);
    return response.success;
  } catch (error) {
    console.error('Error registering push token with server:', error);
    return false;
  }
}

/**
 * Unregister push token from server (on logout)
 */
export async function unregisterPushToken(): Promise<boolean> {
  try {
    const pushToken = await AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN);
    if (pushToken) {
      await api.unregisterPushToken(pushToken);
      await AsyncStorage.removeItem(STORAGE_KEYS.PUSH_TOKEN);
    }
    return true;
  } catch (error) {
    console.error('Error unregistering push token:', error);
    return false;
  }
}

/**
 * Add notification received listener
 */
export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.Subscription | null {
  if (!isNativePlatform) return null;
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * Add notification response listener (when user taps notification)
 */
export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.Subscription | null {
  if (!isNativePlatform) return null;
  return Notifications.addNotificationResponseReceivedListener(callback);
}

/**
 * Get last notification response (for handling notification that opened the app)
 */
export async function getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
  if (!isNativePlatform) return null;
  return Notifications.getLastNotificationResponseAsync();
}

/**
 * Clear all notifications
 */
export async function clearAllNotifications() {
  if (!isNativePlatform) return;
  await Notifications.dismissAllNotificationsAsync();
}

/**
 * Get badge count
 */
export async function getBadgeCount(): Promise<number> {
  if (!isNativePlatform) return 0;
  return Notifications.getBadgeCountAsync();
}

/**
 * Set badge count
 */
export async function setBadgeCount(count: number) {
  if (!isNativePlatform) return;
  await Notifications.setBadgeCountAsync(count);
}

/**
 * Schedule a local notification (for reminders)
 */
export async function scheduleLocalNotification(
  title: string,
  body: string,
  data: NotificationData,
  trigger: Notifications.NotificationTriggerInput
): Promise<string> {
  if (!isNativePlatform) return '';
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
    },
    trigger,
  });
}

/**
 * Cancel scheduled notification
 */
export async function cancelScheduledNotification(identifier: string) {
  if (!isNativePlatform) return;
  await Notifications.cancelScheduledNotificationAsync(identifier);
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllScheduledNotifications() {
  if (!isNativePlatform) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Get all scheduled notifications
 */
export async function getScheduledNotifications() {
  if (!isNativePlatform) return [];
  return Notifications.getAllScheduledNotificationsAsync();
}

/**
 * Parse notification data for navigation
 */
export function parseNotificationData(
  notification: Notifications.Notification | Notifications.NotificationResponse
): NotificationData | null {
  const data = 'notification' in notification
    ? notification.notification.request.content.data
    : notification.request.content.data;

  if (!data) return null;

  return {
    type: data.type as NotificationType,
    id: data.id as string | undefined,
    title: data.title as string | undefined,
    eventId: data.eventId as string | undefined,
    url: data.url as string | undefined,
  };
}
