/**
 * Setup script for notification tables
 * Run: node scripts/setup-notification-tables.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function setupTables() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  console.log('Connected to database');

  // Create push tokens table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS nsia_mobile_push_tokens (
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
    )
  `);
  console.log('✓ nsia_mobile_push_tokens table ready');

  // Create notification preferences table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS nsia_notification_preferences (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uid INT NOT NULL UNIQUE,
      events_enabled TINYINT(1) DEFAULT 1,
      prayer_enabled TINYINT(1) DEFAULT 1,
      announcements_enabled TINYINT(1) DEFAULT 1,
      created INT NOT NULL,
      updated INT NOT NULL,
      INDEX idx_uid (uid)
    )
  `);
  console.log('✓ nsia_notification_preferences table ready');

  // Create notification log table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS nsia_notification_log (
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
    )
  `);
  console.log('✓ nsia_notification_log table ready');

  // Create notification/banner table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS nsia_notification (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      type VARCHAR(50) DEFAULT 'general',
      status TINYINT(1) DEFAULT 1,
      display_from INT,
      display_until INT,
      created INT NOT NULL,
      updated INT NOT NULL,
      INDEX idx_status (status),
      INDEX idx_display (display_from, display_until)
    )
  `);
  console.log('✓ nsia_notification table ready');

  // Show current table status
  const [tables] = await connection.execute(`SHOW TABLES LIKE 'nsia_%'`);
  console.log('\nAll NSIA tables:');
  tables.forEach(t => console.log(`  - ${Object.values(t)[0]}`));

  // Show token count
  const [tokenCount] = await connection.execute(`SELECT COUNT(*) as count FROM nsia_mobile_push_tokens WHERE is_active = 1`);
  console.log(`\nActive push tokens: ${tokenCount[0].count}`);

  await connection.end();
  console.log('\nSetup complete!');
}

setupTables().catch(err => {
  console.error('Setup failed:', err);
  process.exit(1);
});
