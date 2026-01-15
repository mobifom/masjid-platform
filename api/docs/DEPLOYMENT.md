# NSIA Mobile API - Deployment Guide

This guide covers deploying the NSIA Mobile API for development, testing, and production environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Configuration](#environment-configuration)
3. [Development Setup](#development-setup)
4. [Test/Staging Deployment](#teststaging-deployment)
5. [Production Deployment](#production-deployment)
6. [Database Setup](#database-setup)
7. [Drupal Integration](#drupal-integration)
8. [Push Notifications Setup](#push-notifications-setup)
9. [Email Configuration](#email-configuration)
10. [SSL/TLS Configuration](#ssltls-configuration)
11. [Process Management](#process-management)
12. [Monitoring & Logging](#monitoring--logging)
13. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **Node.js** 18.x or higher
- **MySQL** 5.7+ or MariaDB 10.3+
- **npm** 8.x or higher
- **Git**

### External Services
- **Stripe Account** - For payment processing
- **Expo Account** - For push notifications
- **Gmail Account** (or other SMTP) - For email notifications

---

## Environment Configuration

### Configuration Files

The API uses environment-specific configuration files:

| File | Purpose |
|------|---------|
| `.env` | Active configuration (copy from template) |
| `.env.example` | Template with all variables documented |
| `.env.development` | Development settings |
| `.env.test` | Test/staging settings |
| `.env.production` | Production settings |

### Setting Up Configuration

```bash
# For development
cp .env.development .env

# For test/staging
cp .env.test .env

# For production
cp .env.production .env
```

Then edit `.env` with your actual credentials.

### Environment Comparison

| Setting | Development | Test/Staging | Production |
|---------|-------------|--------------|------------|
| `NODE_ENV` | `development` | `test` | `production` |
| `API_BASE_URL` | `http://192.168.x.x:3001` | `https://test-api.nsia.co.nz` | `https://api.nsia.co.nz` |
| `DRUPAL_BASE_URL` | `http://localhost:8000` | `https://test.nsia.co.nz` | `https://nsia.co.nz` |
| `WEB_APP_URL` | `http://192.168.x.x:8082` | `https://test.nsia.co.nz` | `https://nsia.co.nz` |
| `STRIPE_SECRET_KEY` | `sk_test_xxx` | `sk_test_xxx` | `sk_live_xxx` |
| `DEBUG` | `true` | `true` | `false` |
| `LOG_LEVEL` | `debug` | `info` | `info` |
| `RATE_LIMIT_MAX` | `1000` | `500` | `100` |
| SSL/TLS | No | Yes | Yes |
| Process Manager | None (npm) | PM2 | PM2 (cluster) |

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Server port | `3001` |
| `API_BASE_URL` | Full API URL | `https://api.nsia.co.nz` |
| `DB_HOST` | Database host | `localhost` |
| `DB_NAME` | Database name | `nsia_events` |
| `DB_USER` | Database user | `nsia_user` |
| `DB_PASSWORD` | Database password | `secure_password` |
| `JWT_SECRET` | JWT signing secret | Random 64-char string |
| `STRIPE_SECRET_KEY` | Stripe API key | `sk_live_xxx` |
| `SMTP_USER` | Email username | `email@gmail.com` |
| `SMTP_PASS` | Email password | Gmail App Password |

---

## Development Setup

### 1. Clone and Install

```bash
git clone <repository-url>
cd nsia-api
npm install
```

### 2. Configure Environment

```bash
cp .env.development .env
# Edit .env with your local settings
```

### 3. Setup Database

```bash
# Create database tables
node scripts/setup-notification-tables.js
```

### 4. Start Development Server

```bash
npm run dev
# Or for production mode locally:
npm start
```

### 5. Verify

```bash
curl http://localhost:3001/api/events
```

---

## Test/Staging Deployment

### 1. Server Setup

```bash
# SSH into test server
ssh user@test.nsia.co.nz

# Clone repository
git clone <repository-url> /var/www/nsia-api
cd /var/www/nsia-api

# Install dependencies
npm install --production
```

### 2. Configure Environment

```bash
cp .env.test .env
nano .env  # Edit with actual credentials
```

### 3. Setup Database

```bash
# Run on MySQL server
mysql -u root -p < scripts/create-tables.sql

# Or use the setup script
node scripts/setup-notification-tables.js
```

### 4. Start with PM2

```bash
# Install PM2 globally
npm install -g pm2

# Start the API
pm2 start src/app.js --name nsia-api-test

# Save PM2 configuration
pm2 save
pm2 startup
```

---

## Production Deployment

### 1. Server Requirements

- Ubuntu 20.04+ or similar Linux distribution
- 2GB+ RAM
- SSL certificate (Let's Encrypt recommended)
- Nginx as reverse proxy

### 2. Initial Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PM2
sudo npm install -g pm2

# Create app directory
sudo mkdir -p /var/www/nsia-api
sudo chown $USER:$USER /var/www/nsia-api
```

### 3. Deploy Application

```bash
cd /var/www/nsia-api
git clone <repository-url> .
npm install --production
cp .env.production .env
nano .env  # Edit with production credentials
```

### 4. Generate Secure Secrets

```bash
# Generate JWT secret
openssl rand -base64 64

# Generate Drupal OAuth secret
openssl rand -base64 32
```

### 5. Nginx Configuration

Create `/etc/nginx/sites-available/nsia-api`:

```nginx
server {
    listen 80;
    server_name api.nsia.co.nz;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.nsia.co.nz;

    ssl_certificate /etc/letsencrypt/live/api.nsia.co.nz/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.nsia.co.nz/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/nsia-api /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 6. SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.nsia.co.nz
```

### 7. Start with PM2

```bash
cd /var/www/nsia-api
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

Create `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'nsia-api',
    script: 'src/app.js',
    instances: 'max',
    exec_mode: 'cluster',
    env_production: {
      NODE_ENV: 'production'
    }
  }]
};
```

---

## Database Setup

### Required Tables

The API requires these custom tables (in addition to Drupal tables):

```sql
-- Push notification tokens
CREATE TABLE nsia_mobile_push_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL,
  push_token VARCHAR(191) NOT NULL UNIQUE,
  device_type VARCHAR(50) DEFAULT 'unknown',
  device_id VARCHAR(191),
  is_active TINYINT(1) DEFAULT 1,
  created INT NOT NULL,
  updated INT NOT NULL,
  INDEX idx_uid (uid),
  INDEX idx_active (is_active)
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

-- Notification log
CREATE TABLE nsia_notification_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  notification_type VARCHAR(50) NOT NULL,
  reference_type VARCHAR(50),
  reference_id INT,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  recipients_count INT DEFAULT 0,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  created INT NOT NULL,
  INDEX idx_type (notification_type),
  INDEX idx_created (created)
);

-- Notifications/banners
CREATE TABLE nsia_notification (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  type VARCHAR(50) DEFAULT 'general',
  status TINYINT(1) DEFAULT 1,
  display_from INT,
  display_until INT,
  created INT NOT NULL,
  updated INT NOT NULL
);
```

### Automated Setup

```bash
node scripts/setup-notification-tables.js
```

---

## Drupal Integration

### Configure NSIA Portal Settings

1. Go to `/admin/config/nsia/settings` in Drupal
2. Enter the API URL (e.g., `https://api.nsia.co.nz`)
3. Generate an API admin token:

```bash
curl -X POST https://api.nsia.co.nz/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"your_password"}'
```

4. Copy the `token` from the response and paste it in the settings form

### Automatic Event Notifications

When properly configured, the Drupal module will automatically:
- Send push notifications when events are published
- Send email notifications to users with events enabled
- Log all notification attempts

---

## Push Notifications Setup

### 1. Create Expo Project

```bash
cd /path/to/nsia-mobile
npx eas-cli init
```

### 2. Get Access Token

1. Go to https://expo.dev/accounts/[username]/settings/access-tokens
2. Create a new token
3. Add to `.env`:

```
EXPO_ACCESS_TOKEN=your_token_here
```

### 3. Test Push Notifications

```bash
node scripts/test-notifications.js
```

---

## Email Configuration

### Gmail Setup

1. Enable 2-Factor Authentication on your Gmail account
2. Go to https://myaccount.google.com/apppasswords
3. Create a new App Password for "Mail"
4. Add to `.env`:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
EMAIL_FROM=NSIA <your-email@gmail.com>
```

### Testing Email

```bash
node -e "
require('dotenv').config();
const nodemailer = require('nodemailer');
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
transporter.verify().then(() => console.log('SMTP OK')).catch(console.error);
"
```

---

## SSL/TLS Configuration

### Using Let's Encrypt

```bash
sudo certbot certonly --nginx -d api.nsia.co.nz
```

### Auto-renewal

```bash
sudo certbot renew --dry-run
```

---

## Process Management

### PM2 Commands

```bash
# Start
pm2 start ecosystem.config.js --env production

# Stop
pm2 stop nsia-api

# Restart
pm2 restart nsia-api

# View logs
pm2 logs nsia-api

# Monitor
pm2 monit

# List processes
pm2 list
```

### Auto-restart on Server Reboot

```bash
pm2 startup
pm2 save
```

---

## Monitoring & Logging

### View Logs

```bash
# PM2 logs
pm2 logs nsia-api --lines 100

# System logs
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Health Check Endpoint

```bash
curl https://api.nsia.co.nz/api/events
```

---

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed
```
Error: ECONNREFUSED 127.0.0.1:3306
```
**Solution:** Check MySQL is running and credentials are correct.

#### 2. Push Notifications Not Sending
**Solution:**
- Verify `EXPO_ACCESS_TOKEN` is set
- Check `nsia_mobile_push_tokens` table has active tokens
- Run `node scripts/test-notifications.js`

#### 3. Emails Not Sending
**Solution:**
- Verify SMTP credentials
- For Gmail, ensure App Password is used (not regular password)
- Check firewall allows outbound port 587

#### 4. JWT Token Errors
**Solution:**
- Ensure `JWT_SECRET` is set and consistent across restarts
- Check token expiration (`JWT_EXPIRES_IN`)

### Debug Mode

Enable debug logging:
```
DEBUG=true
LOG_LEVEL=debug
```

### Support

For issues, contact the development team or check:
- API logs: `pm2 logs nsia-api`
- Drupal logs: `/admin/reports/dblog`
- Nginx logs: `/var/log/nginx/error.log`
