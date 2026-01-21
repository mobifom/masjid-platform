/**
 * Authentication Controller
 */

const {
  getTokensFromCredentials,
  refreshAccessToken,
  revokeToken,
  getAuthorizeUrl,
  exchangeCodeForTokens,
} = require('../config/oauth');
const { query, insert } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const {
  sendPasswordResetEmail,
  sendActivationEmail,
  sendWelcomeEmail,
} = require('../services/email.service');

/**
 * Get JWT secret - fails if not configured
 */
function getJWTSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET environment variable must be configured with at least 32 characters');
  }
  return secret;
}

/**
 * Validate password strength
 */
function validatePasswordStrength(password) {
  if (!password || password.length < 12) {
    return { valid: false, message: 'Password must be at least 12 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  return { valid: true };
}

/**
 * Generate a secure random token
 */
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Login with username and password
 */
async function login(req, res) {
  const { username, password } = req.body;

  // Get user info from database
  const users = await query(
    `SELECT uid, name, mail, pass, status
     FROM users_field_data
     WHERE (name = ? OR mail = ?)`,
    [username, username]
  );

  if (!users || users.length === 0) {
    throw ApiError.unauthorized('Invalid username or password');
  }

  const user = users[0];

  // Check if account is activated
  if (user.status === 0) {
    throw ApiError.forbidden('Please activate your account. Check your email for the activation link.');
  }

  // Try bcrypt verification first (for mobile-registered users)
  let isValidPassword = false;
  if (user.pass && user.pass.startsWith('$2')) {
    isValidPassword = await bcrypt.compare(password, user.pass);
  }

  // If bcrypt fails, try Drupal OAuth
  if (!isValidPassword) {
    try {
      const tokens = await getTokensFromCredentials(username, password);

      return res.json({
        success: true,
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        expires_in: tokens.expiresIn,
        token_type: tokens.tokenType,
        user: {
          uid: user.uid,
          username: user.name,
          email: user.mail,
        },
      });
    } catch (error) {
      throw ApiError.unauthorized('Invalid username or password');
    }
  }

  // Generate JWT token for bcrypt-verified users
  const jwtSecret = getJWTSecret();
  const accessToken = jwt.sign(
    { uid: user.uid, username: user.name, email: user.mail },
    jwtSecret,
    { expiresIn: '24h' }
  );
  const refreshToken = jwt.sign(
    { uid: user.uid, type: 'refresh' },
    jwtSecret,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: 86400,
    token_type: 'Bearer',
    user: {
      uid: user.uid,
      username: user.name,
      email: user.mail,
    },
  });
}

/**
 * Register a new user
 */
async function register(req, res) {
  const { email, username, password, first_name, last_name } = req.body;

  // Check if user already exists
  const existingUser = await query(
    `SELECT uid FROM users_field_data WHERE name = ? OR mail = ?`,
    [username, email]
  );

  if (existingUser && existingUser.length > 0) {
    throw ApiError.conflict('Username or email already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Generate UUID for Drupal
  const uuid = crypto.randomUUID();
  const timestamp = Math.floor(Date.now() / 1000);

  try {
    // Insert into users table
    const userId = await insert(
      `INSERT INTO users (uuid, langcode)
       VALUES (?, 'en')`,
      [uuid]
    );

    // Insert into users_field_data with status = 0 (inactive until email verification)
    await insert(
      `INSERT INTO users_field_data
       (uid, langcode, preferred_langcode, preferred_admin_langcode, name, pass, mail, timezone, status, created, changed, access, login, init, default_langcode)
       VALUES (?, 'en', 'en', NULL, ?, ?, ?, 'Pacific/Auckland', 0, ?, ?, 0, 0, ?, 1)`,
      [userId, username, hashedPassword, email, timestamp, timestamp, email]
    );

    // Add authenticated role
    await insert(
      `INSERT INTO user__roles (bundle, deleted, entity_id, revision_id, langcode, delta, roles_target_id)
       VALUES ('user', 0, ?, ?, 'en', 0, 'authenticated')`,
      [userId, userId]
    );

    // Generate activation token
    const activationToken = generateToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store activation token
    await insert(
      `INSERT INTO nsia_auth_tokens (user_id, token, type, expires_at)
       VALUES (?, ?, 'activation', ?)`,
      [userId, activationToken, expiresAt]
    );

    // Send activation email
    try {
      await sendActivationEmail({
        email,
        username,
        token: activationToken,
      });
    } catch (emailError) {
      console.error('Failed to send activation email:', emailError);
      // Continue anyway - in dev mode, email is logged
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to activate your account.',
      requires_activation: true,
      user: {
        uid: userId,
        username,
        email,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    throw ApiError.internal('Failed to create user account');
  }
}

/**
 * Activate account with token
 */
async function activateAccount(req, res) {
  const { token } = req.query;

  if (!token) {
    throw ApiError.badRequest('Activation token is required');
  }

  // Find valid token
  const tokens = await query(
    `SELECT t.*, u.name, u.mail
     FROM nsia_auth_tokens t
     JOIN users_field_data u ON t.user_id = u.uid
     WHERE t.token = ? AND t.type = 'activation' AND t.used_at IS NULL AND t.expires_at > NOW()`,
    [token]
  );

  if (!tokens || tokens.length === 0) {
    throw ApiError.badRequest('Invalid or expired activation token');
  }

  const tokenData = tokens[0];

  // Activate user
  await query(
    `UPDATE users_field_data SET status = 1 WHERE uid = ?`,
    [tokenData.user_id]
  );

  // Mark token as used
  await query(
    `UPDATE nsia_auth_tokens SET used_at = NOW() WHERE id = ?`,
    [tokenData.id]
  );

  // Send welcome email
  try {
    await sendWelcomeEmail({
      email: tokenData.mail,
      username: tokenData.name,
    });
  } catch (emailError) {
    console.error('Failed to send welcome email:', emailError);
  }

  // Return HTML page for web or redirect for mobile
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const redirectUrl = `${mobileScheme}://activation-success`;

  res.send(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Account Activated - ${orgName}</title>
  <meta http-equiv="refresh" content="3;url=${redirectUrl}">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; background: #f5f5f5; }
    .container { text-align: center; padding: 40px; background: white; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); max-width: 400px; }
    .success-icon { font-size: 64px; margin-bottom: 20px; }
    h1 { color: #2e7d32; margin: 0 0 10px; }
    p { color: #666; margin: 10px 0; }
    .btn { display: inline-block; margin-top: 20px; padding: 12px 24px; background: #0073e6; color: white; text-decoration: none; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="success-icon">&#10003;</div>
    <h1>Account Activated!</h1>
    <p>Your ${orgName} account has been successfully activated.</p>
    <p>Redirecting to the app...</p>
    <a href="${redirectUrl}" class="btn">Open App</a>
  </div>
</body>
</html>
  `);
}

/**
 * Resend activation email
 */
async function resendActivation(req, res) {
  const { email } = req.body;

  // Find user
  const users = await query(
    `SELECT uid, name, mail, status FROM users_field_data WHERE mail = ?`,
    [email]
  );

  if (!users || users.length === 0) {
    // Return success to prevent email enumeration
    return res.json({
      success: true,
      message: 'If an account exists with this email, an activation link will be sent.',
    });
  }

  const user = users[0];

  // Check if already activated
  if (user.status === 1) {
    return res.json({
      success: true,
      message: 'Your account is already activated. You can log in.',
    });
  }

  // Invalidate old activation tokens
  await query(
    `UPDATE nsia_auth_tokens SET used_at = NOW() WHERE user_id = ? AND type = 'activation' AND used_at IS NULL`,
    [user.uid]
  );

  // Generate new activation token
  const activationToken = generateToken();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  await insert(
    `INSERT INTO nsia_auth_tokens (user_id, token, type, expires_at)
     VALUES (?, ?, 'activation', ?)`,
    [user.uid, activationToken, expiresAt]
  );

  // Send activation email
  try {
    await sendActivationEmail({
      email: user.mail,
      username: user.name,
      token: activationToken,
    });
  } catch (emailError) {
    console.error('Failed to send activation email:', emailError);
  }

  res.json({
    success: true,
    message: 'If an account exists with this email, an activation link will be sent.',
  });
}

/**
 * Request password reset
 */
async function forgotPassword(req, res) {
  const { email } = req.body;

  // Check if user exists
  const users = await query(
    `SELECT uid, name, mail FROM users_field_data WHERE mail = ? AND status = 1`,
    [email]
  );

  // Always return success to prevent email enumeration
  if (!users || users.length === 0) {
    return res.json({
      success: true,
      message: 'If an account exists with this email, a password reset link will be sent.',
    });
  }

  const user = users[0];

  // Invalidate old reset tokens
  await query(
    `UPDATE nsia_auth_tokens SET used_at = NOW() WHERE user_id = ? AND type = 'password_reset' AND used_at IS NULL`,
    [user.uid]
  );

  // Generate password reset token
  const resetToken = generateToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Store token
  await insert(
    `INSERT INTO nsia_auth_tokens (user_id, token, type, expires_at)
     VALUES (?, ?, 'password_reset', ?)`,
    [user.uid, resetToken, expiresAt]
  );

  // Send password reset email
  try {
    await sendPasswordResetEmail({
      email: user.mail,
      username: user.name,
      token: resetToken,
    });
  } catch (emailError) {
    console.error('Failed to send password reset email:', emailError);
  }

  res.json({
    success: true,
    message: 'If an account exists with this email, a password reset link will be sent.',
  });
}

/**
 * Validate reset token
 */
async function validateResetToken(req, res) {
  const { token } = req.query;

  if (!token) {
    throw ApiError.badRequest('Reset token is required');
  }

  // Find valid token
  const tokens = await query(
    `SELECT t.*, u.name, u.mail
     FROM nsia_auth_tokens t
     JOIN users_field_data u ON t.user_id = u.uid
     WHERE t.token = ? AND t.type = 'password_reset' AND t.used_at IS NULL AND t.expires_at > NOW()`,
    [token]
  );

  if (!tokens || tokens.length === 0) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  res.json({
    success: true,
    valid: true,
    email: tokens[0].mail,
  });
}

/**
 * Reset password with token
 */
async function resetPassword(req, res) {
  const { token, password } = req.body;

  if (!token || !password) {
    throw ApiError.badRequest('Token and new password are required');
  }

  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    throw ApiError.badRequest(passwordValidation.message);
  }

  // Find valid token
  const tokens = await query(
    `SELECT t.*, u.name, u.mail
     FROM nsia_auth_tokens t
     JOIN users_field_data u ON t.user_id = u.uid
     WHERE t.token = ? AND t.type = 'password_reset' AND t.used_at IS NULL AND t.expires_at > NOW()`,
    [token]
  );

  if (!tokens || tokens.length === 0) {
    throw ApiError.badRequest('Invalid or expired reset token');
  }

  const tokenData = tokens[0];

  // Hash new password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Update password
  await query(
    `UPDATE users_field_data SET pass = ?, changed = ? WHERE uid = ?`,
    [hashedPassword, Math.floor(Date.now() / 1000), tokenData.user_id]
  );

  // Mark token as used
  await query(
    `UPDATE nsia_auth_tokens SET used_at = NOW() WHERE id = ?`,
    [tokenData.id]
  );

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now log in with your new password.',
  });
}

/**
 * Initiate Google OAuth flow
 */
async function initiateGoogleOAuth(req, res) {
  const { redirect_uri } = req.body;
  const state = crypto.randomBytes(32).toString('hex');

  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const authorizeUrl = getAuthorizeUrl(state, redirect_uri || `${mobileScheme}://oauth-callback`);

  res.json({
    success: true,
    authorize_url: authorizeUrl,
    state,
  });
}

/**
 * Handle OAuth callback
 */
async function handleOAuthCallback(req, res) {
  const { code, state } = req.query;

  if (!code) {
    throw ApiError.badRequest('Authorization code is required');
  }

  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  try {
    const tokens = await exchangeCodeForTokens(code, `${mobileScheme}://oauth-callback`);

    res.json({
      success: true,
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_in: tokens.expiresIn,
      token_type: tokens.tokenType,
    });
  } catch (error) {
    throw ApiError.unauthorized('Failed to exchange authorization code');
  }
}

/**
 * Refresh access token
 */
async function refreshToken(req, res) {
  const { refresh_token } = req.body;

  try {
    const tokens = await refreshAccessToken(refresh_token);

    res.json({
      success: true,
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expires_in: tokens.expiresIn,
      token_type: tokens.tokenType,
    });
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }
}

/**
 * Logout and revoke tokens
 */
async function logout(req, res) {
  const authHeader = req.headers.authorization;
  const token = authHeader ? authHeader.substring(7) : null;

  if (token) {
    await revokeToken(token);
  }

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
}

/**
 * Get current user info
 */
async function getCurrentUser(req, res) {
  const user = req.user;

  // Get additional user fields if needed
  const userFields = await query(
    `SELECT u.uid, u.name, u.mail, u.created, u.access, u.login
     FROM users_field_data u
     WHERE u.uid = ?`,
    [user.uid]
  );

  if (!userFields || userFields.length === 0) {
    throw ApiError.notFound('User not found');
  }

  const userData = userFields[0];

  // Get user roles
  const roles = await query(
    `SELECT roles_target_id as role FROM user__roles WHERE entity_id = ?`,
    [user.uid]
  );

  res.json({
    success: true,
    user: {
      uid: userData.uid,
      username: userData.name,
      email: userData.mail,
      created: userData.created,
      last_access: userData.access,
      last_login: userData.login,
      roles: roles.map(r => r.role),
    },
  });
}

module.exports = {
  login,
  register,
  activateAccount,
  resendActivation,
  forgotPassword,
  validateResetToken,
  resetPassword,
  initiateGoogleOAuth,
  handleOAuthCallback,
  refreshToken,
  logout,
  getCurrentUser,
};
