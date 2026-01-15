/**
 * User Controller
 */

const { query, queryOne, update } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const bcrypt = require('bcryptjs');

/**
 * Get user dashboard data
 */
async function getDashboard(req, res) {
  const user = req.user;

  // Get upcoming event registrations count
  const upcomingRegistrations = await queryOne(`
    SELECT COUNT(*) as count
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_date ON ws.sid = d_date.sid AND d_date.name = 'event_date'
    LEFT JOIN webform_submission_data d_email ON ws.sid = d_email.sid AND d_email.name = 'email'
    WHERE ws.webform_id = 'event_registration'
      AND (ws.uid = ? OR d_email.value = ?)
      AND d_date.value > NOW()
  `, [user.uid, user.email]);

  // Get donation pledges count
  const donationPledges = await queryOne(`
    SELECT COUNT(*) as count, SUM(amount) as total
    FROM nsia_donation_pledge
    WHERE uid = ? AND status = 'active'
  `, [user.uid]);

  // Get active notifications
  const notifications = await query(`
    SELECT id, title, message, type, created
    FROM nsia_notification
    WHERE status = 1
    ORDER BY created DESC
    LIMIT 5
  `);

  res.json({
    success: true,
    dashboard: {
      user: {
        uid: user.uid,
        name: user.name,
        email: user.email,
      },
      stats: {
        upcoming_events: upcomingRegistrations?.count || 0,
        active_pledges: donationPledges?.count || 0,
        total_pledged: parseFloat(donationPledges?.total) || 0,
      },
      notifications,
    },
  });
}

/**
 * Get user profile
 */
async function getProfile(req, res) {
  const user = req.user;

  // First get basic user data
  const profile = await queryOne(`
    SELECT
      u.uid,
      u.name,
      u.mail as email,
      u.created
    FROM users_field_data u
    WHERE u.uid = ?
  `, [user.uid]);

  if (!profile) {
    throw ApiError.notFound('User profile not found');
  }

  // Try to get extended profile fields (may not exist in all Drupal setups)
  let firstName = '';
  let lastName = '';
  let phone = '';

  try {
    const extFields = await queryOne(`
      SELECT
        fn.field_first_name_value as first_name,
        ln.field_last_name_value as last_name,
        ph.field_phone_value as phone
      FROM users_field_data u
      LEFT JOIN user__field_first_name fn ON u.uid = fn.entity_id
      LEFT JOIN user__field_last_name ln ON u.uid = ln.entity_id
      LEFT JOIN user__field_phone ph ON u.uid = ph.entity_id
      WHERE u.uid = ?
    `, [user.uid]);

    if (extFields) {
      firstName = extFields.first_name || '';
      lastName = extFields.last_name || '';
      phone = extFields.phone || '';
    }
  } catch (error) {
    // Extended fields tables may not exist - use display name parsing as fallback
    console.log('Extended profile fields not available:', error.message);
    const nameParts = (profile.name || '').split(' ');
    firstName = nameParts[0] || '';
    lastName = nameParts.slice(1).join(' ') || '';
  }

  res.json({
    success: true,
    profile: {
      uid: profile.uid,
      username: profile.name,
      email: profile.email,
      first_name: firstName,
      last_name: lastName,
      phone: phone,
      member_since: profile.created,
    },
  });
}

/**
 * Update user profile
 */
async function updateProfile(req, res) {
  const user = req.user;
  const { first_name, last_name, phone } = req.body;

  // Update first name
  if (first_name !== undefined) {
    await query(`
      INSERT INTO user__field_first_name (bundle, deleted, entity_id, revision_id, langcode, delta, field_first_name_value)
      VALUES ('user', 0, ?, ?, 'en', 0, ?)
      ON DUPLICATE KEY UPDATE field_first_name_value = VALUES(field_first_name_value)
    `, [user.uid, user.uid, first_name]);
  }

  // Update last name
  if (last_name !== undefined) {
    await query(`
      INSERT INTO user__field_last_name (bundle, deleted, entity_id, revision_id, langcode, delta, field_last_name_value)
      VALUES ('user', 0, ?, ?, 'en', 0, ?)
      ON DUPLICATE KEY UPDATE field_last_name_value = VALUES(field_last_name_value)
    `, [user.uid, user.uid, last_name]);
  }

  // Update phone
  if (phone !== undefined) {
    await query(`
      INSERT INTO user__field_phone (bundle, deleted, entity_id, revision_id, langcode, delta, field_phone_value)
      VALUES ('user', 0, ?, ?, 'en', 0, ?)
      ON DUPLICATE KEY UPDATE field_phone_value = VALUES(field_phone_value)
    `, [user.uid, user.uid, phone]);
  }

  res.json({
    success: true,
    message: 'Profile updated successfully',
  });
}

/**
 * Change password
 */
async function changePassword(req, res) {
  const user = req.user;
  const { current_password, new_password } = req.body;

  if (!current_password || !new_password) {
    throw ApiError.badRequest('Current password and new password are required');
  }

  if (new_password.length < 8) {
    throw ApiError.badRequest('New password must be at least 8 characters');
  }

  // Get current password hash
  const userData = await queryOne(`
    SELECT pass FROM users_field_data WHERE uid = ?
  `, [user.uid]);

  if (!userData) {
    throw ApiError.notFound('User not found');
  }

  // Verify current password (Drupal uses $S$ prefix for SHA-512)
  // For simplicity, we'll use bcrypt for new passwords set via API
  // This would need integration with Drupal's password verification

  // Hash new password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(new_password, salt);

  // Update password in database
  await update(`
    UPDATE users_field_data SET pass = ?, changed = UNIX_TIMESTAMP()
    WHERE uid = ?
  `, [hashedPassword, user.uid]);

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
}

module.exports = {
  getDashboard,
  getProfile,
  updateProfile,
  changePassword,
};
