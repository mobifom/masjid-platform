# NSIA Mobile App - Deployment Guide

This guide covers building and deploying the NSIA Mobile App for development, testing, and production environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Development Setup](#development-setup)
4. [Building for Testing](#building-for-testing)
5. [Production Deployment](#production-deployment)
6. [App Store Submission](#app-store-submission)
7. [Push Notifications Setup](#push-notifications-setup)
8. [Over-the-Air Updates](#over-the-air-updates)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **Node.js** 18.x or higher
- **npm** 8.x or higher (or Yarn)
- **Expo CLI** (`npm install -g expo-cli`)
- **EAS CLI** (`npm install -g eas-cli`)
- **Git**
- **Xcode** 14+ (for iOS builds, macOS only)
- **Android Studio** (for Android builds)

### Accounts Required
- **Expo Account** - https://expo.dev/signup
- **Apple Developer Account** - For iOS App Store ($99/year)
- **Google Play Developer Account** - For Google Play Store ($25 one-time)

---

## Environment Configuration

### Configuration Files

The app uses dynamic configuration based on environment:

| File | Purpose |
|------|---------|
| `app.config.js` | Dynamic Expo configuration |
| `.env.development` | Development settings |
| `.env.test` | Test/staging settings |
| `.env.production` | Production settings |
| `.env.example` | Template with documentation |

### Environment Profiles

The app supports three environments:

| Setting | Development | Test/Staging | Production |
|---------|-------------|--------------|------------|
| **APP_ENV** | `development` | `test` | `production` |
| **Config File** | `.env.development` | `.env.test` | `.env.production` |
| **API URL** | `http://192.168.x.x:3001` | `https://test-api.nsia.co.nz` | `https://api.nsia.co.nz` |
| **Drupal URL** | `http://192.168.x.x:8000` | `https://test.nsia.co.nz` | `https://nsia.co.nz` |
| **iOS Bundle ID** | `nz.co.nsia.mobile.development` | `nz.co.nsia.mobile.test` | `nz.co.nsia.mobile` |
| **Android Package** | `nz.co.nsia.mobile.development` | `nz.co.nsia.mobile.test` | `nz.co.nsia.mobile` |
| **Debug Mode** | `true` | `true` | `false` |
| **EAS Profile** | `development` | `preview` | `production` |
| **Build Type (Android)** | APK | APK | App Bundle (AAB) |
| **Distribution** | Internal | Internal | App Stores |
| **OTA Updates Channel** | N/A | `preview` | `production` |

### Setting Up Configuration

```bash
# For development
cp .env.development .env

# For test/staging
cp .env.test .env

# For production
cp .env.production .env
```

Or set environment at runtime:

```bash
APP_ENV=development npx expo start
APP_ENV=production npx expo start
```

---

## Development Setup

### 1. Clone Repository

```bash
git clone <repository-url> nsia-mobile
cd nsia-mobile
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
```

### 3. Configure Environment

```bash
# Copy development config
cp .env.development .env

# Edit with your local IP address
nano .env
```

Update `.env` with your machine's IP:

```
APP_ENV=development
API_URL=http://YOUR_LOCAL_IP:3001
DRUPAL_URL=http://YOUR_LOCAL_IP:8000
```

Find your IP:
```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig
```

### 4. Login to Expo

```bash
npx eas login
```

### 5. Start Development Server

```bash
# Start Expo development server
npx expo start

# With specific environment
APP_ENV=development npx expo start

# Clear cache if needed
npx expo start --clear
```

### 6. Run on Device/Simulator

```bash
# iOS Simulator
npx expo start --ios

# Android Emulator
npx expo start --android

# Scan QR code with Expo Go app for physical device
```

---

## Building for Testing

### Development Builds (Internal Testing)

Development builds include development tools and can connect to local servers.

#### iOS Development Build

```bash
# Build for iOS simulator
APP_ENV=development npx eas build --profile development --platform ios

# Build for physical device (requires provisioning)
APP_ENV=development npx eas build --profile development:device --platform ios
```

#### Android Development Build

```bash
# Build APK for testing
APP_ENV=development npx eas build --profile development --platform android
```

### Preview Builds (Staging/QA)

Preview builds use test/staging API and are suitable for QA testing.

```bash
# Build for both platforms
APP_ENV=test npx eas build --profile preview --platform all

# iOS only
APP_ENV=test npx eas build --profile preview --platform ios

# Android only
APP_ENV=test npx eas build --profile preview --platform android
```

### EAS Build Configuration

Create/update `eas.json`:

```json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": {
        "APP_ENV": "development"
      },
      "ios": {
        "simulator": true
      },
      "android": {
        "buildType": "apk"
      }
    },
    "development:device": {
      "developmentClient": true,
      "distribution": "internal",
      "env": {
        "APP_ENV": "development"
      },
      "ios": {
        "simulator": false
      }
    },
    "preview": {
      "distribution": "internal",
      "env": {
        "APP_ENV": "test"
      },
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "env": {
        "APP_ENV": "production"
      },
      "ios": {
        "resourceClass": "m-medium"
      },
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "your-apple-id@email.com",
        "ascAppId": "YOUR_APP_STORE_CONNECT_APP_ID",
        "appleTeamId": "YOUR_TEAM_ID"
      },
      "android": {
        "serviceAccountKeyPath": "./google-service-account.json",
        "track": "production"
      }
    }
  }
}
```

---

## Production Deployment

### 1. Pre-Deployment Checklist

- [ ] Update app version in `app.config.js`
- [ ] Test all features on both platforms
- [ ] Verify production API URL is correct
- [ ] Check all environment variables are set
- [ ] Review app store metadata and screenshots
- [ ] Ensure push notification certificates are valid

### 2. Build Production App

```bash
# Build for both platforms
APP_ENV=production npx eas build --profile production --platform all

# Or build separately
APP_ENV=production npx eas build --profile production --platform ios
APP_ENV=production npx eas build --profile production --platform android
```

### 3. Version Management

Update version in `app.config.js`:

```javascript
// app.config.js
export default ({ config }) => {
  return {
    ...config,
    version: '1.2.0',  // User-facing version
    ios: {
      ...config.ios,
      buildNumber: '15',  // Increment for each iOS build
    },
    android: {
      ...config.android,
      versionCode: 15,  // Increment for each Android build
    },
  };
};
```

### 4. Download Built Apps

```bash
# List recent builds
npx eas build:list

# Download specific build
npx eas build:download --id BUILD_ID
```

---

## App Store Submission

### iOS App Store

#### 1. Configure App Store Connect

1. Login to [App Store Connect](https://appstoreconnect.apple.com)
2. Create new app or select existing
3. Fill in app information:
   - App name: NSIA
   - Bundle ID: `nz.co.nsia.mobile`
   - SKU: `nsia-mobile`
   - Primary language: English

#### 2. Submit via EAS

```bash
# Submit to App Store
APP_ENV=production npx eas submit --platform ios --latest

# Or submit specific build
APP_ENV=production npx eas submit --platform ios --id BUILD_ID
```

#### 3. Manual Submission (Alternative)

1. Download `.ipa` from EAS
2. Open **Transporter** app on macOS
3. Upload the `.ipa` file
4. Go to App Store Connect to submit for review

#### 4. App Store Review

- Review typically takes 24-48 hours
- Respond promptly to any reviewer questions
- Common rejection reasons:
  - Missing privacy policy
  - Broken functionality
  - Incomplete metadata

### Google Play Store

#### 1. Set Up Google Play Console

1. Login to [Google Play Console](https://play.google.com/console)
2. Create new app:
   - App name: NSIA
   - Default language: English
   - App or game: App
   - Free or paid: Free

#### 2. Create Service Account

1. Go to **Setup > API access** in Play Console
2. Create service account with **Release Manager** role
3. Download JSON key file
4. Save as `google-service-account.json` in project root

#### 3. Submit via EAS

```bash
# Submit to Google Play
APP_ENV=production npx eas submit --platform android --latest

# Or submit specific build
APP_ENV=production npx eas submit --platform android --id BUILD_ID
```

#### 4. Release Tracks

- **Internal testing**: Limited to 100 testers
- **Closed testing**: Invite-only testing
- **Open testing**: Public beta
- **Production**: Full release

```bash
# Submit to specific track
npx eas submit --platform android --latest --track internal
npx eas submit --platform android --latest --track production
```

---

## Push Notifications Setup

### 1. Expo Push Notification Service

The app uses Expo's push notification service. No additional configuration needed for basic setup.

### 2. iOS Push Notifications

#### Generate APNs Key

1. Go to [Apple Developer Portal](https://developer.apple.com)
2. Navigate to **Certificates, Identifiers & Profiles**
3. Go to **Keys** and create new key
4. Enable **Apple Push Notifications service (APNs)**
5. Download the `.p8` key file

#### Configure in Expo

```bash
# Upload APNs key to Expo
npx eas credentials

# Select iOS > Push Notifications > Upload
```

### 3. Android Push Notifications

#### Generate FCM Server Key

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create project or select existing
3. Go to **Project Settings > Cloud Messaging**
4. Copy **Server Key**

#### Configure in Expo

```bash
# Upload FCM key to Expo
npx eas credentials

# Select Android > Push Notifications > Upload
```

### 4. Testing Push Notifications

```bash
# Send test notification via Expo
npx expo push:send --to EXPO_PUSH_TOKEN --title "Test" --body "Hello!"

# Or use the API
curl -X POST https://api.nsia.co.nz/api/notifications/test \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"user_id": 123}'
```

---

## Over-the-Air Updates

EAS Update allows pushing JavaScript updates without app store review.

### 1. Configure EAS Update

```bash
# Initialize EAS Update
npx eas update:configure
```

### 2. Create Update

```bash
# Create update for production
APP_ENV=production npx eas update --branch production --message "Bug fixes"

# Create update for preview/staging
APP_ENV=test npx eas update --branch preview --message "New features"
```

### 3. Update Channels

Configure in `eas.json`:

```json
{
  "build": {
    "preview": {
      "channel": "preview"
    },
    "production": {
      "channel": "production"
    }
  }
}
```

### 4. Rollback Update

```bash
# List updates
npx eas update:list

# Rollback to previous update
npx eas update:republish --group UPDATE_GROUP_ID
```

---

## Troubleshooting

### Common Issues

#### 1. Build Fails

```bash
# Clear Expo cache
npx expo start --clear

# Clear EAS cache
npx eas build --clear-cache --platform all

# Check for dependency issues
npm audit fix
```

#### 2. Push Notifications Not Working

1. Verify push token is registered in database
2. Check Expo push credentials: `npx eas credentials`
3. Test with Expo push tool
4. Check API logs for notification errors

#### 3. API Connection Failed

```bash
# Verify API is running
curl http://YOUR_API_URL/health

# Check app configuration
grep API_URL .env
```

#### 4. iOS Simulator Build Fails

```bash
# Install iOS simulator
xcode-select --install

# Accept Xcode license
sudo xcodebuild -license accept

# Rebuild
npx eas build --profile development --platform ios
```

#### 5. Android Build Fails

```bash
# Check Java version (requires JDK 11+)
java -version

# Set JAVA_HOME if needed
export JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-11.jdk/Contents/Home
```

### Debug Commands

```bash
# Check Expo status
npx expo doctor

# View build logs
npx eas build:view BUILD_ID

# List credentials
npx eas credentials

# Check project configuration
npx expo config
```

### Useful Links

- [Expo Documentation](https://docs.expo.dev)
- [EAS Build Documentation](https://docs.expo.dev/build/introduction)
- [EAS Submit Documentation](https://docs.expo.dev/submit/introduction)
- [App Store Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Policy](https://play.google.com/about/developer-content-policy/)

---

## Quick Reference

### Development Workflow

```bash
# Start development
npm install
cp .env.development .env
npx expo start

# Build for testing
APP_ENV=test npx eas build --profile preview --platform all

# Build for production
APP_ENV=production npx eas build --profile production --platform all

# Submit to stores
APP_ENV=production npx eas submit --platform all --latest

# Push OTA update
APP_ENV=production npx eas update --branch production --message "Update description"
```

### Environment Commands

```bash
# Development
APP_ENV=development npx expo start

# Test/Staging
APP_ENV=test npx expo start

# Production (local testing only)
APP_ENV=production npx expo start
```
