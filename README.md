# Masjid Platform - Multi-Tenant Solution

A centralized platform hosting multiple mosques and Islamic organizations with a single deployment.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Masjid Platform                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Mobile App (One app for all)                │    │
│  │         Users select their masjid on first launch        │    │
│  └─────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Multi-Tenant API (Node.js)                  │    │
│  │         X-Organization-ID header for context             │    │
│  └─────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │           Shared MySQL Database                          │    │
│  │         organization_id on all tables                    │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Organizations:                                                  │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐            │
│  │  NSIA   │  │  Masjid │  │  Islamic│  │   ...   │            │
│  │         │  │   XYZ   │  │  Center │  │         │            │
│  └─────────┘  └─────────┘  └─────────┘  └─────────┘            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Key Differences from White-Label

| Aspect | White-Label (masjid-saas) | Multi-Tenant (masjid-platform) |
|--------|---------------------------|--------------------------------|
| Deployment | One per organization | Single central deployment |
| Database | Separate per org | Shared with org_id |
| Mobile App | Branded per org | One app, org selection |
| API | Separate per org | Single API with org context |
| Cost | Higher (multiple servers) | Lower (shared resources) |
| Customization | Full control | Config-based branding |

## Project Structure

```
masjid-platform/
├── api/                     # Multi-tenant Node.js API
│   └── src/
│       ├── config/
│       │   └── database.js
│       ├── middleware/
│       │   ├── multiTenant.js    # Org context extraction
│       │   ├── auth.js
│       │   └── errorHandler.js
│       ├── routes/
│       │   ├── index.js
│       │   ├── organizations.routes.js  # Public org endpoints
│       │   ├── auth.routes.js
│       │   ├── events.routes.js
│       │   └── ...
│       └── app.js
├── mobile/                  # Single mobile app for all orgs
│   ├── app/
│   │   ├── (organization)/  # Org selection screens
│   │   │   ├── _layout.tsx
│   │   │   └── select.tsx
│   │   ├── (auth)/          # Auth screens
│   │   ├── (tabs)/          # Main app tabs
│   │   └── _layout.tsx      # Root layout with org check
│   └── src/
│       ├── store/
│       │   ├── authStore.ts
│       │   └── organizationStore.ts  # Selected org state
│       └── services/
│           ├── api.ts       # API with X-Organization-ID
│           └── organizations.ts
├── database/
│   └── schema.sql           # Multi-tenant schema
├── docs/
└── scripts/
```

## Database Schema

All tables include `organization_id` foreign key:

```sql
-- Organizations table stores all orgs
CREATE TABLE organizations (
    id INT PRIMARY KEY,
    uuid VARCHAR(36) UNIQUE,
    slug VARCHAR(100) UNIQUE,
    name VARCHAR(255),
    short_name VARCHAR(50),
    branding JSON,       -- Colors, logo, etc.
    features JSON,       -- Enabled features
    stripe_public_key VARCHAR(255),
    status ENUM('active', 'pending', 'suspended'),
    ...
);

-- All data tables reference organization
CREATE TABLE users (
    uid INT PRIMARY KEY,
    organization_id INT NOT NULL,
    email VARCHAR(255),
    ...
    FOREIGN KEY (organization_id) REFERENCES organizations(id)
);

CREATE TABLE events (
    id INT PRIMARY KEY,
    organization_id INT NOT NULL,
    title VARCHAR(255),
    ...
    FOREIGN KEY (organization_id) REFERENCES organizations(id)
);
```

## API Organization Context

All API requests (except `/api/organizations`) require organization context:

```bash
# Via header (recommended)
curl -H "X-Organization-ID: nsia" https://api.masjid-platform.com/api/events

# Via subdomain
curl https://nsia.masjid-platform.com/api/events

# Via query param (dev only)
curl https://api.masjid-platform.com/api/events?org=nsia
```

### Organization Context Middleware

The middleware extracts organization from:
1. `X-Organization-ID` header (slug or UUID)
2. Subdomain (e.g., `nsia.masjid-platform.com`)
3. Query parameter `?org=` (development only)
4. JWT token (for authenticated requests)

## Mobile App Flow

1. **First Launch**: Show organization selection screen
2. **Search/Browse**: Find masjid by name or location
3. **Select**: Store organization ID locally
4. **Use App**: All API calls include `X-Organization-ID` header
5. **Switch**: Option to change organization in settings

### Organization Selection Screen

```
┌──────────────────────────────┐
│   Select Your Masjid         │
│   Choose your local masjid   │
├──────────────────────────────┤
│ 🔍 [Search by name or city ] │
├──────────────────────────────┤
│ ┌────────────────────────┐   │
│ │ 🕌 NSIA                │   │
│ │    Auckland, NZ        │ → │
│ └────────────────────────┘   │
│ ┌────────────────────────┐   │
│ │ 🕌 Masjid Al-Noor     │   │
│ │    Sydney, AU          │ → │
│ └────────────────────────┘   │
│ ┌────────────────────────┐   │
│ │ 🕌 Islamic Center      │   │
│ │    Melbourne, AU       │ → │
│ └────────────────────────┘   │
└──────────────────────────────┘
```

## API Endpoints

### Public (No org context needed)
```
GET  /api/organizations          # List all organizations
GET  /api/organizations/search   # Search by name/location
GET  /api/organizations/nearby   # Find by GPS coordinates
GET  /api/organizations/:slug    # Get org details
POST /api/organizations/register # Register new org
```

### Organization-scoped (Requires X-Organization-ID)
```
# Auth
POST /api/auth/login             # Login (org-specific user)
POST /api/auth/register          # Register new user
POST /api/auth/forgot-password   # Request password reset
GET  /api/auth/me                # Get current user

# Events
GET  /api/events                 # List events
GET  /api/events/:id             # Get event details
POST /api/events/:id/register    # Register for event

# Prayer Times
GET  /api/prayer-times           # Today's times
GET  /api/prayer-times/week      # Weekly schedule

# Donations
GET  /api/donations/options      # Donation options
POST /api/donations/register     # Register pledge

# User
GET  /api/user/dashboard         # User dashboard
GET  /api/user/profile           # User profile
PUT  /api/user/profile           # Update profile
```

## Quick Start

### 1. Setup Database

```bash
# Create database
mysql -u root -p -e "CREATE DATABASE masjid_platform;"

# Run schema
mysql -u root -p masjid_platform < database/schema.sql
```

### 2. Configure API

```bash
cd api
cp .env.example .env
# Edit .env with your database credentials
```

```env
# .env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=masjid_platform

JWT_SECRET=your-secret-key
PORT=3001
```

### 3. Start API

```bash
cd api
npm install
npm run dev
```

### 4. Register an Organization

```bash
curl -X POST http://localhost:3001/api/organizations/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "North Shore Islamic Association",
    "short_name": "NSIA",
    "email": "info@nsia.org.nz",
    "admin_email": "admin@nsia.org.nz",
    "admin_password": "securepassword",
    "address_city": "Auckland",
    "address_country": "New Zealand",
    "timezone": "Pacific/Auckland",
    "currency": "NZD"
  }'
```

### 5. Approve Organization (Platform Admin)

```sql
UPDATE organizations SET status = 'active' WHERE slug = 'nsia';
```

### 6. Start Mobile App

```bash
cd mobile
npm install
npx expo start
```

### 7. Test API with Organization Context

```bash
# List organizations
curl http://localhost:3001/api/organizations

# Get events for NSIA
curl -H "X-Organization-ID: nsia" http://localhost:3001/api/events
```

## Platform Admin

Platform admins manage all organizations:

- Approve/reject new organization registrations
- View platform-wide analytics
- Manage plans/subscriptions
- Handle support requests

## Organization Features

Each organization can enable/disable features:

```json
{
  "features": {
    "events": { "enabled": true },
    "prayerTimes": { "enabled": true },
    "donations": { "enabled": true },
    "volunteers": { "enabled": true }
  }
}
```

## Organization Branding

Organizations can customize their appearance:

```json
{
  "branding": {
    "colors": {
      "primary": "#1B5E20",
      "secondary": "#4CAF50",
      "accent": "#FFC107"
    },
    "logo_url": "https://example.com/logo.png"
  }
}
```

## Deployment

### Single Server Setup

```
┌────────────────────────────────┐
│           Nginx                │
│   (SSL, reverse proxy)         │
├────────────────────────────────┤
│     Node.js API (PM2)          │
│     Port 3001                  │
├────────────────────────────────┤
│       MySQL Database           │
└────────────────────────────────┘
```

### Production Checklist

- [ ] Set up MySQL with proper user permissions
- [ ] Configure Nginx with SSL
- [ ] Run API with PM2 cluster mode
- [ ] Set up automated backups
- [ ] Configure monitoring/alerts
- [ ] Create platform admin account
- [ ] Deploy mobile app to App Store/Play Store

## Cost Comparison

| 10 Organizations | White-Label | Multi-Tenant |
|------------------|-------------|--------------|
| Servers | 10 | 1 |
| Databases | 10 | 1 |
| Monthly Hosting | ~$500-800 | ~$50-100 |
| Maintenance | 10x | 1x |
| Mobile Apps | 10 | 1 |

## Security Considerations

- All data is isolated by `organization_id`
- Users can only access data for their organization
- Admin users can only manage their organization
- Platform admins have access to all organizations
- All sensitive data is encrypted
- Rate limiting per organization

## License

Contact for licensing information.
