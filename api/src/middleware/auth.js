/**
 * Authentication Middleware
 * Validates OAuth2 tokens from Drupal
 */

const { validateToken } = require('../config/oauth');
const { query } = require('../config/database');

/**
 * Middleware to require authentication
 * Validates the Bearer token and attaches user to request
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No valid authorization token provided',
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Validate token with Drupal OAuth
    const userInfo = await validateToken(token);

    if (!userInfo) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid or expired token',
      });
    }

    // Get additional user data from database
    const userData = await query(
      `SELECT uid, name, mail, status, created
       FROM users_field_data
       WHERE uid = ? AND status = 1`,
      [userInfo.sub || userInfo.uid]
    );

    if (!userData || userData.length === 0) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User not found or inactive',
      });
    }

    // Attach user to request
    req.user = {
      uid: userData[0].uid,
      username: userData[0].name,
      email: userData[0].mail,
      status: userData[0].status,
      created: userData[0].created,
      ...userInfo,
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({
      error: 'Authentication Error',
      message: 'Failed to validate authentication',
    });
  }
}

/**
 * Optional authentication middleware
 * If token provided, validates and attaches user, but doesn't require it
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without user
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);
    const userInfo = await validateToken(token);

    if (userInfo) {
      const userData = await query(
        `SELECT uid, name, mail, status, created
         FROM users_field_data
         WHERE uid = ? AND status = 1`,
        [userInfo.sub || userInfo.uid]
      );

      if (userData && userData.length > 0) {
        req.user = {
          uid: userData[0].uid,
          username: userData[0].name,
          email: userData[0].mail,
          status: userData[0].status,
          created: userData[0].created,
          ...userInfo,
        };
      }
    }

    next();
  } catch (error) {
    // Don't fail on optional auth errors
    console.warn('Optional auth validation failed:', error.message);
    req.user = null;
    next();
  }
}

/**
 * Middleware to check for admin role
 * Must be used after requireAuth
 */
async function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required',
    });
  }

  try {
    // Check if user has administrator role in Drupal
    const roles = await query(
      `SELECT roles_target_id as role
       FROM user__roles
       WHERE entity_id = ?`,
      [req.user.uid]
    );

    const isAdmin = roles.some(r => r.role === 'administrator');

    if (!isAdmin) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Administrator access required',
      });
    }

    req.user.isAdmin = true;
    next();
  } catch (error) {
    console.error('Admin check error:', error);
    return res.status(500).json({
      error: 'Authorization Error',
      message: 'Failed to verify administrator status',
    });
  }
}

module.exports = {
  requireAuth,
  optionalAuth,
  requireAdmin,
};
