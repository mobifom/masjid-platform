/**
 * Test script for notifications
 * Run: node scripts/test-notifications.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function testNotifications() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  console.log('=== Notification System Test ===\n');

  // Check users
  const [users] = await connection.execute(`
    SELECT uid, name, mail FROM users_field_data WHERE status = 1 AND mail IS NOT NULL LIMIT 5
  `);
  console.log(`Active users with email: ${users.length}`);
  users.forEach(u => console.log(`  - ${u.name} (${u.mail})`));

  // Check push tokens
  const [tokens] = await connection.execute(`
    SELECT pt.push_token, pt.uid, u.name
    FROM nsia_mobile_push_tokens pt
    LEFT JOIN users_field_data u ON pt.uid = u.uid
    WHERE pt.is_active = 1
  `);
  console.log(`\nActive push tokens: ${tokens.length}`);
  tokens.forEach(t => console.log(`  - ${t.name || 'Unknown'}: ${t.push_token.substring(0, 30)}...`));

  // Check notification preferences
  const [prefs] = await connection.execute(`SELECT COUNT(*) as count FROM nsia_notification_preferences`);
  console.log(`\nNotification preferences records: ${prefs[0].count}`);

  // Check notification log
  const [logs] = await connection.execute(`SELECT * FROM nsia_notification_log ORDER BY created DESC LIMIT 5`);
  console.log(`\nRecent notification log entries: ${logs.length}`);
  logs.forEach(l => console.log(`  - [${l.notification_type}] ${l.title}: sent=${l.sent_count}, failed=${l.failed_count}`));

  // Check active notifications/banners
  const [notifications] = await connection.execute(`SELECT * FROM nsia_notification WHERE status = 1`);
  console.log(`\nActive notifications/banners: ${notifications.length}`);
  notifications.forEach(n => console.log(`  - ${n.title}`));

  // Configuration status
  console.log('\n=== Configuration Status ===');
  console.log(`EXPO_ACCESS_TOKEN: ${process.env.EXPO_ACCESS_TOKEN ? '✓ Set' : '✗ Not set (optional but recommended)'}`);
  console.log(`SMTP_HOST: ${process.env.SMTP_HOST || 'Not set'}`);
  console.log(`SMTP_USER: ${process.env.SMTP_USER === 'your-email@gmail.com' ? '✗ Using placeholder' : (process.env.SMTP_USER ? '✓ Set' : '✗ Not set')}`);
  console.log(`EMAIL_FROM: ${process.env.EMAIL_FROM || 'Not set'}`);

  console.log('\n=== API Endpoints ===');
  const baseUrl = process.env.API_BASE_URL || 'http://localhost:3001';
  console.log(`GET  ${baseUrl}/api/notifications                  - Get active notifications`);
  console.log(`POST ${baseUrl}/api/notifications/push-tokens      - Register push token`);
  console.log(`GET  ${baseUrl}/api/notifications/preferences      - Get notification prefs`);
  console.log(`PUT  ${baseUrl}/api/notifications/preferences      - Update notification prefs`);
  console.log(`POST ${baseUrl}/api/notifications/admin/announcement - Send announcement`);
  console.log(`POST ${baseUrl}/api/notifications/admin/event       - Send event notification`);
  console.log(`GET  ${baseUrl}/api/notifications/admin/stats       - Get notification stats`);

  await connection.end();

  console.log('\n=== Next Steps ===');
  if (tokens.length === 0) {
    console.log('1. No push tokens registered. Open the mobile app and log in to register a token.');
  }
  if (process.env.SMTP_USER === 'your-email@gmail.com') {
    console.log('2. Configure SMTP in .env file for email notifications.');
    console.log('   For Gmail, create an App Password at: https://myaccount.google.com/apppasswords');
  }
  if (!process.env.EXPO_ACCESS_TOKEN) {
    console.log('3. (Optional) Set EXPO_ACCESS_TOKEN for higher rate limits.');
    console.log('   Create at: https://expo.dev/accounts/[your-username]/settings/access-tokens');
  }
}

testNotifications().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
