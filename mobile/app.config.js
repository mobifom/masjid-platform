/**
 * Masjid Platform - Multi-Tenant Mobile App Configuration
 *
 * This app serves multiple organizations. Users select their organization
 * on first launch, and the app dynamically loads that organization's
 * branding and configuration.
 *
 * Usage:
 *   Development: APP_ENV=development npx expo start
 *   Test/Staging: APP_ENV=test npx expo start
 *   Production:   APP_ENV=production npx expo start (or EAS Build)
 *
 * Environment Variables:
 *   APP_ENV          - Environment name (development, test, production)
 *   API_URL          - Override API URL
 */

// Environment configurations
const ENV_CONFIG = {
  development: {
    apiUrl: 'http://192.168.4.212:3001',
    debugMode: true,
  },
  test: {
    apiUrl: 'https://test-api.masjid-platform.com',
    debugMode: true,
  },
  production: {
    apiUrl: 'https://api.masjid-platform.com',
    debugMode: false,
  },
};

// Determine current environment
const APP_ENV = process.env.APP_ENV || 'development';
const envConfig = ENV_CONFIG[APP_ENV] || ENV_CONFIG.development;

// Allow environment variable overrides
const apiUrl = process.env.API_URL || envConfig.apiUrl;

export default ({ config }) => {
  return {
    ...config,
    name: APP_ENV === 'production' ? 'Masjid Platform' : `Masjid Platform (${APP_ENV})`,
    slug: 'masjid-platform',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: 'masjidplatform',
    userInterfaceStyle: 'automatic',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#1a5f2a',
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: APP_ENV === 'production'
        ? 'com.masjidplatform.app'
        : `com.masjidplatform.app.${APP_ENV}`,
      infoPlist: {
        UIBackgroundModes: ['remote-notification'],
        NSLocationWhenInUseUsageDescription: 'We use your location to find nearby masjids.',
        NSAppTransportSecurity: {
          NSAllowsArbitraryLoads: APP_ENV === 'development',
          NSAllowsLocalNetworking: true,
        },
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#1a5f2a',
      },
      package: APP_ENV === 'production'
        ? 'com.masjidplatform.app'
        : `com.masjidplatform.app.${APP_ENV}`,
      permissions: [
        'NOTIFICATIONS',
        'VIBRATE',
        'ACCESS_FINE_LOCATION',
        'ACCESS_COARSE_LOCATION',
      ],
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [{ scheme: 'masjidplatform' }],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    web: {
      bundler: 'metro',
      output: 'static',
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-location',
        {
          locationAlwaysAndWhenInUsePermission: 'Allow $(PRODUCT_NAME) to use your location to find nearby masjids.',
        },
      ],
      [
        'expo-notifications',
        {
          icon: './assets/notification-icon.png',
          color: '#1a5f2a',
          sounds: [],
        },
      ],
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      router: {
        origin: false,
      },
      // Dynamic configuration values
      appEnv: APP_ENV,
      apiUrl: apiUrl,
      debugMode: envConfig.debugMode,
      // Multi-tenant platform
      isMultiTenant: true,
      eas: {
        projectId: 'your-eas-project-id',
      },
    },
    owner: 'masjidplatform',
  };
};
