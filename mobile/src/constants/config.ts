/**
 * App Configuration Constants
 *
 * All environment-specific values are loaded from app.config.js
 * via Expo Constants. This ensures configuration is centralized
 * and can be changed per environment without code changes.
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Get configuration from Expo manifest
const expoConfig = Constants.expoConfig?.extra || {};

// Environment
export const APP_ENV = expoConfig.appEnv || 'development';
export const DEBUG_MODE = expoConfig.debugMode || false;

// API URLs - loaded from environment config
export const API_URL = expoConfig.apiUrl || 'http://localhost:3001';
export const DRUPAL_URL = expoConfig.drupalUrl || 'http://localhost:8000';

// Prayer Times
export const MASJID_GUID = expoConfig.masjidGuid || 'a20258ef-3d9f-4f5c-8153-86cd42b4fdea';

// Organization Branding - loaded from environment config
export const ORG_NAME = expoConfig.orgName || 'Masjid Platform';
export const ORG_SHORT_NAME = expoConfig.orgShortName || 'Masjid';
export const ORG_TAGLINE = expoConfig.orgTagline || '';
export const ORG_EMAIL = expoConfig.orgEmail || 'info@example.com';
export const ORG_FEEDBACK_EMAIL = expoConfig.orgFeedbackEmail || 'feedback@example.com';
export const MOBILE_SCHEME = expoConfig.mobileScheme || 'app';
export const APP_VERSION = expoConfig.appVersion || '1.0.0';

// Log configuration in development
if (DEBUG_MODE && __DEV__) {
  console.log('=== App Configuration ===');
  console.log('Environment:', APP_ENV);
  console.log('API URL:', API_URL);
  console.log('Drupal URL:', DRUPAL_URL);
  console.log('=========================');
}

export const COLORS = {
  primary: '#1a5f2a',
  primaryDark: '#0d4a1c',
  primaryLight: '#2d7a3d',
  secondary: '#f5a623',
  background: '#f5f5f5',
  white: '#ffffff',
  black: '#000000',
  gray: '#666666',
  lightGray: '#e0e0e0',
  error: '#dc3545',
  success: '#28a745',
  warning: '#ffc107',
  info: '#17a2b8',
};

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
};

export const PRAYER_NAMES = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
} as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  PRAYER_TIMES_CACHE: 'prayer_times_cache',
  NOTIFICATION_PREFS: 'notification_prefs',
  PUSH_TOKEN: 'push_token',
};
