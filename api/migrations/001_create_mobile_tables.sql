-- NSIA Mobile App Database Migration
-- Version: 001
-- Description: Create tables for mobile app functionality

-- Push notification tokens
CREATE TABLE IF NOT EXISTS nsia_mobile_push_tokens (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    push_token VARCHAR(191) NOT NULL,
    device_type ENUM('ios', 'android', 'unknown') NOT NULL DEFAULT 'unknown',
    device_id VARCHAR(191),
    is_active TINYINT(1) DEFAULT 1,
    created INT NOT NULL,
    updated INT NOT NULL,
    UNIQUE KEY unique_push_token (push_token),
    INDEX idx_uid (uid),
    INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Prayer notification preferences
CREATE TABLE IF NOT EXISTS nsia_prayer_notification_prefs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    prayer_name ENUM('fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha') NOT NULL,
    enabled TINYINT(1) DEFAULT 1,
    minutes_before INT DEFAULT 15,
    sound VARCHAR(64) DEFAULT 'default',
    created INT NOT NULL,
    updated INT NOT NULL,
    UNIQUE KEY unique_user_prayer (uid, prayer_name),
    INDEX idx_uid (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mobile OAuth tokens (for session management)
CREATE TABLE IF NOT EXISTS nsia_mobile_oauth_tokens (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    access_token TEXT NOT NULL,
    refresh_token TEXT NOT NULL,
    access_token_expires INT NOT NULL,
    refresh_token_expires INT NOT NULL,
    client_id VARCHAR(64) NOT NULL,
    device_id VARCHAR(191),
    created INT NOT NULL,
    INDEX idx_uid (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Prayer times cache (for offline support)
CREATE TABLE IF NOT EXISTS nsia_prayer_times_cache (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    date DATE NOT NULL,
    masjid_guid VARCHAR(64) NOT NULL,
    fajr_time TIME,
    sunrise_time TIME,
    dhuhr_time TIME,
    asr_time TIME,
    maghrib_time TIME,
    isha_time TIME,
    hijri_date VARCHAR(64),
    created INT NOT NULL,
    UNIQUE KEY unique_date_masjid (date, masjid_guid),
    INDEX idx_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- General notification preferences
CREATE TABLE IF NOT EXISTS nsia_notification_preferences (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    uid INT UNSIGNED NOT NULL,
    events_enabled TINYINT(1) DEFAULT 1,
    prayer_enabled TINYINT(1) DEFAULT 1,
    announcements_enabled TINYINT(1) DEFAULT 1,
    created INT NOT NULL,
    updated INT NOT NULL,
    UNIQUE KEY unique_uid (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Migration tracking
CREATE TABLE IF NOT EXISTS nsia_migrations (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    migration VARCHAR(191) NOT NULL,
    executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_migration (migration)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Record this migration
INSERT INTO nsia_migrations (migration) VALUES ('001_create_mobile_tables')
ON DUPLICATE KEY UPDATE executed_at = CURRENT_TIMESTAMP;
