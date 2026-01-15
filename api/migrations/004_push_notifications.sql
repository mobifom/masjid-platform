-- Push Notifications Database Tables
-- Run this migration to set up push notification support

-- Push tokens table
CREATE TABLE IF NOT EXISTS nsia_mobile_push_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL,
  push_token VARCHAR(200) NOT NULL,
  device_type VARCHAR(20) DEFAULT 'unknown',
  device_id VARCHAR(100) DEFAULT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created INT NOT NULL,
  updated INT NOT NULL,
  UNIQUE KEY unique_token (push_token),
  INDEX idx_uid (uid),
  INDEX idx_active (is_active),
  INDEX idx_updated (updated)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notification preferences table
CREATE TABLE IF NOT EXISTS nsia_notification_preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid INT NOT NULL UNIQUE,
  events_enabled TINYINT(1) DEFAULT 1,
  prayer_enabled TINYINT(1) DEFAULT 1,
  announcements_enabled TINYINT(1) DEFAULT 1,
  created INT NOT NULL,
  updated INT NOT NULL,
  INDEX idx_uid (uid)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications table (for in-app notifications/announcements)
CREATE TABLE IF NOT EXISTS nsia_notification (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  type VARCHAR(50) DEFAULT 'general',
  status TINYINT(1) DEFAULT 1,
  display_from INT DEFAULT NULL,
  display_until INT DEFAULT NULL,
  created INT NOT NULL,
  updated INT NOT NULL,
  INDEX idx_status (status),
  INDEX idx_display (display_from, display_until)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notification log table (tracks sent notifications)
CREATE TABLE IF NOT EXISTS nsia_notification_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  notification_type VARCHAR(50) NOT NULL,
  reference_type VARCHAR(50) DEFAULT NULL,
  reference_id INT DEFAULT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  recipients_count INT DEFAULT 0,
  sent_count INT DEFAULT 0,
  failed_count INT DEFAULT 0,
  created INT NOT NULL,
  INDEX idx_type (notification_type),
  INDEX idx_reference (reference_type, reference_id),
  INDEX idx_created (created)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
