# NSIA Mobile Application Report

## Project Overview

The NSIA (North Shore Islamic Association) Mobile Application is a comprehensive mobile solution designed to serve the Muslim community on Auckland's North Shore. The application provides event management, prayer times, donations, volunteer registration, and community engagement features.

## Technology Stack

### Mobile Application (nsia-mobile)
- **Framework**: React Native with Expo SDK 54
- **Navigation**: Expo Router (file-based routing)
- **State Management**: Zustand
- **Language**: TypeScript
- **UI Components**: Custom components with Ionicons

### Backend API (nsia-api)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (integrated with Drupal)
- **Authentication**: JWT (JSON Web Tokens)
- **Payments**: Stripe
- **Push Notifications**: Expo Server SDK
- **Email**: Nodemailer

## Features Implemented

### 1. Authentication System
- **User Registration**: New users can register with email, name, and password
- **Email Activation**: Account activation via email link
- **Login**: JWT-based authentication with token refresh
- **Password Reset**: Email-based password recovery flow
- **Session Management**: Secure token storage with auto-refresh

### 2. Event Management
- **Event Listing**: Browse upcoming events with responsive grid/list view
- **Event Details**: Full event information with images, dates, location
- **Event Registration**: Multi-attendee registration support
- **Payment Integration**: Stripe checkout for paid events
- **Ticket Generation**: QR code tickets for event entry
- **Sold-out Detection**: Automatic status updates for full events

### 3. Prayer Times
- **Daily Prayer Times**: Fajr, Dhuhr, Asr, Maghrib, Isha
- **Iqamah Times**: Congregation prayer times
- **Next Prayer Display**: Countdown to next prayer
- **Weekly View**: Prayer times for the entire week
- **Prayer Reminders**: Configurable notification settings per prayer

### 4. Donations
- **Donation Options**: Multiple giving categories
- **Direct Debit Setup**: Recurring donation pledges
- **Donation History**: View past contributions
- **Multiple Frequencies**: Weekly, fortnightly, monthly options

### 5. Volunteer Registration
- **Registration Form**: Capture volunteer information
- **Areas of Interest**: Multiple selection options
- **Availability**: Flexible scheduling preferences
- **Skills Capture**: Optional skills and experience

### 6. User Profile & Settings
- **Profile Management**: Update name, email, phone
- **Password Change**: Secure password update
- **Notification Preferences**: Toggle notification categories
- **Prayer Reminders**: Per-prayer notification settings
- **Help & Support**: FAQs, contact information, feedback
- **About**: App version, organization info, social links

### 7. Push Notifications
- **Event Notifications**: New events and reminders
- **Announcement Broadcasts**: Important community updates
- **Payment Confirmations**: Registration success alerts
- **Platform Support**: iOS and Android native notifications
- **Preference Control**: User-configurable notification types

### 8. Responsive Design
- **Phone Support**: iPhone SE to iPhone Pro Max
- **Tablet Support**: iPad Mini to iPad Pro
- **Android Support**: Various screen sizes and resolutions
- **Orientation**: Portrait and landscape modes
- **Grid Layouts**: Adaptive columns based on screen width

## Application Architecture

### Mobile App Structure
```
nsia-mobile/
├── app/                      # Expo Router pages
│   ├── (auth)/              # Authentication screens
│   │   ├── login.tsx
│   │   ├── register.tsx
│   │   ├── forgot-password.tsx
│   │   └── resend-activation.tsx
│   ├── (tabs)/              # Main tab navigation
│   │   ├── index.tsx        # Home/Dashboard
│   │   ├── events.tsx       # Events list
│   │   ├── tickets.tsx      # My tickets
│   │   ├── prayer-times.tsx # Prayer times
│   │   └── profile.tsx      # User profile
│   ├── settings/            # Settings screens
│   │   ├── profile.tsx
│   │   ├── password.tsx
│   │   ├── notifications.tsx
│   │   ├── prayer-reminders.tsx
│   │   ├── help.tsx
│   │   └── about.tsx
│   ├── event/[id].tsx       # Event details
│   ├── event-register/[id].tsx
│   ├── ticket/[id].tsx      # Ticket view
│   ├── donate.tsx
│   ├── volunteer.tsx
│   └── ...
├── src/
│   ├── constants/           # Configuration
│   ├── hooks/               # Custom hooks
│   ├── services/            # API & utilities
│   ├── store/               # Zustand stores
│   ├── types/               # TypeScript types
│   └── utils/               # Helper functions
└── assets/                  # Images & icons
```

### API Structure
```
nsia-api/
├── src/
│   ├── config/              # Configuration
│   │   ├── database.js
│   │   ├── stripe.js
│   │   └── pushNotifications.js
│   ├── controllers/         # Route handlers
│   │   ├── auth.controller.js
│   │   ├── events.controller.js
│   │   ├── notifications.controller.js
│   │   ├── payments.controller.js
│   │   └── ...
│   ├── middleware/          # Express middleware
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── routes/              # API routes
│   ├── services/            # Business logic
│   │   ├── email.service.js
│   │   └── notification.service.js
│   └── app.js               # Express app
└── migrations/              # Database migrations
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | User login |
| POST | /api/auth/register | User registration |
| POST | /api/auth/logout | User logout |
| GET | /api/auth/me | Get current user |
| POST | /api/auth/refresh | Refresh tokens |
| GET | /api/auth/activate | Activate account |
| POST | /api/auth/resend-activation | Resend activation email |
| POST | /api/auth/forgot-password | Request password reset |
| GET | /api/auth/validate-reset-token | Validate reset token |
| POST | /api/auth/reset-password | Reset password |

### Events
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/events | List all events |
| GET | /api/events/:id | Get event details |
| POST | /api/events/:id/register | Register for event |
| POST | /api/events/:id/checkout | Create Stripe checkout |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/payments/verify | Verify payment |
| GET | /api/payments/status | Get payment status |
| POST | /api/payments/webhook | Stripe webhook |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/notifications | Get announcements |
| POST | /api/notifications/push-tokens | Register push token |
| DELETE | /api/notifications/push-tokens | Remove push token |
| GET | /api/notifications/preferences | Get preferences |
| PUT | /api/notifications/preferences | Update preferences |
| POST | /api/notifications/admin/announcement | Send announcement |
| POST | /api/notifications/admin/event | Send event notification |

### User
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/user/dashboard | Get dashboard data |
| GET | /api/user/profile | Get user profile |
| PUT | /api/user/profile | Update profile |
| PUT | /api/user/password | Change password |

## Database Schema

### Push Notification Tables
```sql
-- Push tokens storage
CREATE TABLE nsia_mobile_push_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL,
  push_token VARCHAR(200) NOT NULL UNIQUE,
  device_type VARCHAR(20) DEFAULT 'unknown',
  device_id VARCHAR(100),
  is_active TINYINT(1) DEFAULT 1,
  created INT NOT NULL,
  updated INT NOT NULL
);

-- Notification preferences
CREATE TABLE nsia_notification_preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL UNIQUE,
  events_enabled TINYINT(1) DEFAULT 1,
  prayer_enabled TINYINT(1) DEFAULT 1,
  announcements_enabled TINYINT(1) DEFAULT 1,
  created INT NOT NULL,
  updated INT NOT NULL
);

-- Auth tokens (password reset, activation)
CREATE TABLE nsia_auth_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL,
  token VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL,
  expires_at INT NOT NULL,
  used_at INT DEFAULT NULL,
  created INT NOT NULL
);
```

## Security Considerations

1. **JWT Authentication**: Secure token-based auth with refresh tokens
2. **Password Hashing**: Using bcrypt for password storage
3. **Token Expiration**: Short-lived access tokens (1 hour) with refresh
4. **HTTPS**: All production traffic encrypted
5. **Input Validation**: Server-side validation for all inputs
6. **Rate Limiting**: Protection against brute force attacks
7. **Secure Headers**: CORS and security headers configured

## Deployment Requirements

### Mobile App
1. **EAS Project Setup**: Run `npx eas init` for push notifications
2. **App Store**: iOS App Store submission
3. **Play Store**: Google Play Store submission
4. **Environment Variables**: Update API URLs for production

### API Server
1. **Node.js**: Version 18+ recommended
2. **MySQL**: Access to Drupal database
3. **Environment Variables**:
   - `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
   - `JWT_SECRET`, `JWT_REFRESH_SECRET`
   - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
   - `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASSWORD`
   - `EXPO_ACCESS_TOKEN` (for push notifications)
4. **Process Manager**: PM2 or similar for production

## Testing Checklist

### Authentication
- [ ] User registration with email validation
- [ ] Login with correct/incorrect credentials
- [ ] Password reset flow
- [ ] Token refresh on expiry
- [ ] Logout and session cleanup

### Events
- [ ] Event listing displays correctly
- [ ] Event details show all information
- [ ] Registration for free events
- [ ] Payment flow for paid events
- [ ] Ticket display with QR code

### Push Notifications
- [ ] Token registration on login
- [ ] Notification delivery
- [ ] Navigation from notification
- [ ] Preference toggles work

### Responsive Design
- [ ] iPhone SE (small phone)
- [ ] iPhone 14 Pro (standard phone)
- [ ] iPhone Pro Max (large phone)
- [ ] iPad Mini (small tablet)
- [ ] iPad Pro (large tablet)
- [ ] Android devices

## Known Limitations

1. **Push Notifications on Web**: Not supported (native only)
2. **Offline Mode**: Limited offline functionality
3. **Deep Linking**: Requires app to be installed
4. **Image Caching**: Basic caching implementation

## Future Enhancements

1. **Offline Support**: Cache events and tickets for offline viewing
2. **Biometric Auth**: Face ID / Touch ID login
3. **Calendar Integration**: Add events to device calendar
4. **Social Sharing**: Share events on social media
5. **Multi-language**: Arabic/English support
6. **Analytics**: User engagement tracking
7. **Admin Dashboard**: Mobile admin features

## Repository Links

- **Mobile App**: https://github.com/mobifom/nsia-mobile
- **API Backend**: https://github.com/mobifom/nsia-api

## Support

For issues or questions:
- **Email**: info@nsia.org.nz
- **Phone**: 09 443 6985
- **Website**: https://nsia.org.nz

---

*Report generated: January 2026*
*NSIA Mobile App v1.0.0*
