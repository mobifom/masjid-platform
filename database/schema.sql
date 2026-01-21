-- Masjid Platform - Multi-Tenant Database Schema
-- Single database hosting multiple organizations

-- =====================================================
-- ORGANIZATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS organizations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(50) NOT NULL,
    legal_name VARCHAR(255),
    description TEXT,
    type ENUM('masjid', 'islamic-center', 'community-center', 'school') DEFAULT 'masjid',
    timezone VARCHAR(100) DEFAULT 'UTC',
    locale VARCHAR(10) DEFAULT 'en',
    currency VARCHAR(3) DEFAULT 'USD',

    -- Status
    status ENUM('active', 'inactive', 'pending', 'suspended') DEFAULT 'pending',
    verified_at TIMESTAMP NULL,

    -- Contact
    email VARCHAR(255),
    phone VARCHAR(50),
    website VARCHAR(255),

    -- Address
    address_street VARCHAR(255),
    address_city VARCHAR(100),
    address_state VARCHAR(100),
    address_postcode VARCHAR(20),
    address_country VARCHAR(100),
    address_country_code VARCHAR(2),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),

    -- Branding (JSON)
    branding JSON,

    -- Features (JSON)
    features JSON,

    -- Banking
    bank_name VARCHAR(100),
    bank_account_name VARCHAR(255),
    bank_account_number VARCHAR(50),
    bank_reference VARCHAR(50),

    -- Social media
    social_facebook VARCHAR(255),
    social_instagram VARCHAR(255),
    social_twitter VARCHAR(255),
    social_youtube VARCHAR(255),

    -- Service credentials
    stripe_public_key VARCHAR(255),
    stripe_secret_key TEXT,
    stripe_webhook_secret TEXT,
    stripe_test_mode TINYINT(1) DEFAULT 1,

    masjid_guid VARCHAR(100),

    smtp_host VARCHAR(255),
    smtp_port INT DEFAULT 587,
    smtp_user VARCHAR(255),
    smtp_password TEXT,
    smtp_from_email VARCHAR(255),
    smtp_from_name VARCHAR(100),

    -- Mobile app
    app_name VARCHAR(100),
    app_scheme VARCHAR(50),

    -- Plan
    plan ENUM('free', 'basic', 'pro', 'enterprise') DEFAULT 'free',
    plan_expires_at TIMESTAMP NULL,

    -- Timestamps
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_slug (slug),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    uid INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL,
    username VARCHAR(100),
    password_hash VARCHAR(255),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(50),
    status ENUM('active', 'inactive', 'pending', 'blocked') DEFAULT 'pending',
    email_verified_at TIMESTAMP NULL,
    role ENUM('member', 'volunteer', 'staff', 'admin') DEFAULT 'member',
    google_id VARCHAR(255),
    activation_token VARCHAR(255),
    activation_expires TIMESTAMP NULL,
    reset_token VARCHAR(255),
    reset_expires TIMESTAMP NULL,
    notification_events TINYINT(1) DEFAULT 1,
    notification_announcements TINYINT(1) DEFAULT 1,
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_email_org (organization_id, email),
    INDEX idx_organization (organization_id),
    INDEX idx_email (email),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- PUSH TOKENS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS push_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    user_id INT NOT NULL,
    push_token VARCHAR(255) NOT NULL,
    device_type ENUM('ios', 'android', 'web') DEFAULT 'ios',
    device_id VARCHAR(255),
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_token (push_token),
    INDEX idx_organization (organization_id),
    INDEX idx_user (user_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- EVENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    location VARCHAR(255),
    capacity INT DEFAULT 0,
    registrations_count INT DEFAULT 0,
    is_free TINYINT(1) DEFAULT 1,
    price DECIMAL(10, 2) DEFAULT 0.00,
    registration_required TINYINT(1) DEFAULT 0,
    allow_group_registration TINYINT(1) DEFAULT 1,
    max_per_registration INT DEFAULT 10,
    image_url VARCHAR(500),
    status ENUM('draft', 'published', 'cancelled', 'completed') DEFAULT 'draft',
    featured TINYINT(1) DEFAULT 0,
    category VARCHAR(100),

    -- Discount Settings
    discount_enabled TINYINT(1) DEFAULT 0,
    discount_mode ENUM('tiered', 'bulk') DEFAULT 'tiered',
    tiered_discounts JSON COMMENT 'e.g., {"2": 10, "3": 15, "4+": 20}',
    bulk_discount_threshold INT DEFAULT 0,
    bulk_discount_percent DECIMAL(5, 2) DEFAULT 0.00,

    -- Installment Settings
    installments_enabled TINYINT(1) DEFAULT 0,
    installment_options JSON COMMENT 'e.g., [{"months": 2, "label": "2 Payments"}, {"months": 3, "label": "3 Payments"}]',
    installment_min_amount DECIMAL(10, 2) DEFAULT 50.00,

    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_date (event_date),
    INDEX idx_status (status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- EVENT REGISTRATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS event_registrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    attendees_count INT DEFAULT 1,
    attendee_names JSON,
    ticket_number VARCHAR(50) NOT NULL UNIQUE,
    qr_code TEXT,
    payment_status ENUM('pending', 'paid', 'refunded', 'waived') DEFAULT 'pending',
    payment_amount DECIMAL(10, 2) DEFAULT 0.00,
    payment_id VARCHAR(255),

    -- Discount fields
    original_amount DECIMAL(10, 2) DEFAULT 0.00,
    discount_amount DECIMAL(10, 2) DEFAULT 0.00,
    discount_applied TINYINT(1) DEFAULT 0,
    discount_breakdown JSON,

    -- Installment fields
    installment_plan_id INT NULL,

    checked_in TINYINT(1) DEFAULT 0,
    checked_in_at TIMESTAMP NULL,
    status ENUM('confirmed', 'cancelled', 'waitlisted', 'no_show') DEFAULT 'confirmed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_event (event_id),
    INDEX idx_user (user_id),
    INDEX idx_ticket (ticket_number),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- INSTALLMENT PLANS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS installment_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    user_id INT NOT NULL,
    event_id INT NOT NULL,
    registration_id INT NOT NULL,

    total_amount DECIMAL(10, 2) NOT NULL,
    installment_count INT NOT NULL,
    amount_per_installment DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',

    paid_count INT DEFAULT 0,
    paid_amount DECIMAL(10, 2) DEFAULT 0.00,
    remaining_amount DECIMAL(10, 2) NOT NULL,

    stripe_subscription_id VARCHAR(255),
    stripe_customer_id VARCHAR(255),

    status ENUM('active', 'completed', 'cancelled', 'defaulted') DEFAULT 'active',
    next_payment_date DATE,
    last_payment_date DATE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_user (user_id),
    INDEX idx_event (event_id),
    INDEX idx_registration (registration_id),
    INDEX idx_status (status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- INSTALLMENT PAYMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS installment_payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    installment_plan_id INT NOT NULL,
    payment_number INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    due_date DATE NOT NULL,
    paid_date DATE,
    stripe_payment_intent_id VARCHAR(255),
    stripe_invoice_id VARCHAR(255),
    status ENUM('pending', 'paid', 'failed', 'overdue') DEFAULT 'pending',
    failure_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_plan (installment_plan_id),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (installment_plan_id) REFERENCES installment_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- DONATIONS TABLE (Enhanced with multiple payment methods)
-- =====================================================
CREATE TABLE IF NOT EXISTS donations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    user_id INT,
    type ENUM('one-time', 'recurring', 'pledge') DEFAULT 'one-time',
    amount DECIMAL(10, 2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    frequency ENUM('daily', 'weekly', 'bi-weekly', 'monthly', 'yearly') NULL,
    donor_bank VARCHAR(100),
    donor_account_number VARCHAR(50),
    payment_method ENUM('bank_transfer', 'stripe', 'cash', 'pledge') DEFAULT 'bank_transfer',
    payment_id VARCHAR(255),
    stripe_session_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    reference_code VARCHAR(50) COMMENT 'For bank transfer identification',
    purpose VARCHAR(100) COMMENT 'general, zakat, sadaqah, masjid, education, etc.',
    message TEXT,
    status ENUM('pledged', 'pending', 'paid', 'completed', 'cancelled', 'failed') DEFAULT 'pledged',
    donor_name VARCHAR(255),
    donor_email VARCHAR(255),
    is_anonymous TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_user (user_id),
    INDEX idx_status (status),
    INDEX idx_reference (reference_code),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- ORGANIZATION DONATION SETTINGS
-- =====================================================
CREATE TABLE IF NOT EXISTS organization_donation_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL UNIQUE,
    stripe_enabled TINYINT(1) DEFAULT 1,
    bank_transfer_enabled TINYINT(1) DEFAULT 1,
    pledge_enabled TINYINT(1) DEFAULT 1,
    purposes JSON COMMENT 'Available donation purposes',
    suggested_amounts JSON COMMENT 'Suggested donation amounts',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- VOLUNTEERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS volunteers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    user_id INT NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(255),
    phone VARCHAR(50),
    areas_of_interest JSON,
    availability JSON,
    skills TEXT,
    experience TEXT,
    message TEXT,
    status ENUM('pending', 'approved', 'rejected', 'inactive', 'withdrawn') DEFAULT 'pending',
    approved_by INT,
    approved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY unique_user_org (organization_id, user_id),
    INDEX idx_organization (organization_id),
    INDEX idx_status (status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(uid) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- NOTIFICATIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    organization_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    type ENUM('announcement', 'event', 'prayer', 'system') DEFAULT 'announcement',
    status ENUM('draft', 'active', 'expired') DEFAULT 'draft',
    display_from TIMESTAMP NULL,
    display_until TIMESTAMP NULL,
    show_as_banner TINYINT(1) DEFAULT 0,
    push_sent TINYINT(1) DEFAULT 0,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_organization (organization_id),
    INDEX idx_status (status),
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- PLATFORM ADMINS (Super admins for the platform)
-- =====================================================
CREATE TABLE IF NOT EXISTS platform_admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    status ENUM('active', 'inactive') DEFAULT 'active',
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- INSERT DEFAULT PLATFORM ADMIN
-- =====================================================
-- Password: admin123 (change this!)
INSERT INTO platform_admins (email, password_hash, name, status) VALUES
('admin@masjid-platform.com', '$2b$10$rQZ5QDf5y1V5F5F5F5F5F.example.hash', 'Platform Admin', 'active')
ON DUPLICATE KEY UPDATE name = name;
