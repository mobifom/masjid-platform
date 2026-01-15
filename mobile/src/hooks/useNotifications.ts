/**
 * useNotifications Hook
 * Manages push notification registration and handling
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import {
  registerForPushNotifications,
  registerPushTokenWithServer,
  addNotificationReceivedListener,
  addNotificationResponseListener,
  getLastNotificationResponse,
  parseNotificationData,
  NotificationData,
} from '../services/notifications';
import { useAuthStore } from '../store/authStore';

// Check if we're on a native platform
const isNativePlatform = Platform.OS === 'ios' || Platform.OS === 'android';

export function useNotifications() {
  const { user, isAuthenticated } = useAuthStore();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notification, setNotification] = useState<Notifications.Notification | null>(null);
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  // Handle notification navigation
  const handleNotificationNavigation = useCallback((data: NotificationData) => {
    if (!data) return;

    switch (data.type) {
      case 'event':
        if (data.eventId) {
          router.push(`/event/${data.eventId}`);
        } else {
          router.push('/(tabs)/events');
        }
        break;
      case 'announcement':
        router.push('/(tabs)'); // Go to home for announcements
        break;
      case 'reminder':
        if (data.eventId) {
          router.push(`/event/${data.eventId}`);
        }
        break;
      default:
        // For general notifications, check if there's a URL
        if (data.url) {
          router.push(data.url as any);
        }
        break;
    }
  }, []);

  // Initialize push notifications
  useEffect(() => {
    // Skip on web platform
    if (!isNativePlatform) return;
    if (!isAuthenticated) return;

    const initializeNotifications = async () => {
      // Register for push notifications
      const token = await registerForPushNotifications();
      if (token) {
        setExpoPushToken(token);
        // Register token with server
        await registerPushTokenWithServer(token);
      }
    };

    initializeNotifications();

    // Set up notification listeners
    const notifListener = addNotificationReceivedListener((notification) => {
      setNotification(notification);
    });
    notificationListener.current = notifListener;

    const respListener = addNotificationResponseListener((response) => {
      const data = parseNotificationData(response);
      if (data) {
        handleNotificationNavigation(data);
      }
    });
    responseListener.current = respListener;

    // Check if app was opened from a notification
    getLastNotificationResponse().then((response) => {
      if (response) {
        const data = parseNotificationData(response);
        if (data) {
          handleNotificationNavigation(data);
        }
      }
    });

    // Cleanup
    return () => {
      if (isNativePlatform) {
        if (notificationListener.current) {
          notificationListener.current.remove();
        }
        if (responseListener.current) {
          responseListener.current.remove();
        }
      }
    };
  }, [isAuthenticated, handleNotificationNavigation]);

  return {
    expoPushToken,
    notification,
  };
}
