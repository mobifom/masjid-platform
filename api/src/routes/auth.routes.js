/**
 * Authentication Routes
 */

const express = require('express');
const { body, query, validationResult } = require('express-validator');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Validation rules
const loginValidation = [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const registerValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('first_name').optional().isString(),
  body('last_name').optional().isString(),
];

const emailValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
];

const resetPasswordValidation = [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const refreshTokenValidation = [
  body('refresh_token').notEmpty().withMessage('Refresh token is required'),
];

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      error: 'Validation Error',
      message: 'Invalid request data',
      details: errors.array(),
    });
  }
  next();
};

/**
 * POST /api/auth/login
 * Login with username/password
 */
router.post('/login', loginValidation, validate, asyncHandler(authController.login));

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', registerValidation, validate, asyncHandler(authController.register));

/**
 * GET /api/auth/activate
 * Activate account with token from email
 */
router.get('/activate', asyncHandler(authController.activateAccount));

/**
 * POST /api/auth/resend-activation
 * Resend activation email
 */
router.post('/resend-activation', emailValidation, validate, asyncHandler(authController.resendActivation));

/**
 * POST /api/auth/forgot-password
 * Request password reset
 */
router.post('/forgot-password', emailValidation, validate, asyncHandler(authController.forgotPassword));

/**
 * GET /api/auth/validate-reset-token
 * Validate a password reset token
 */
router.get('/validate-reset-token', asyncHandler(authController.validateResetToken));

/**
 * POST /api/auth/reset-password
 * Reset password with token
 */
router.post('/reset-password', resetPasswordValidation, validate, asyncHandler(authController.resetPassword));

/**
 * POST /api/auth/oauth/google
 * Initiate Google OAuth flow
 */
router.post('/oauth/google', asyncHandler(authController.initiateGoogleOAuth));

/**
 * GET /api/auth/oauth/callback
 * Handle OAuth callback
 */
router.get('/oauth/callback', asyncHandler(authController.handleOAuthCallback));

/**
 * POST /api/auth/refresh
 * Refresh access token
 */
router.post('/refresh', refreshTokenValidation, validate, asyncHandler(authController.refreshToken));

/**
 * POST /api/auth/logout
 * Logout and revoke tokens
 */
router.post('/logout', requireAuth, asyncHandler(authController.logout));

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', requireAuth, asyncHandler(authController.getCurrentUser));

module.exports = router;
