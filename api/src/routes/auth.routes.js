/**
 * Authentication Routes
 */

const express = require('express');
const { body, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const authController = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

// Strict rate limiting for sensitive auth endpoints
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    success: false,
    error: 'Too many attempts. Please try again in 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Less strict rate limiting for account activation
const activationRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 attempts per hour
  message: {
    success: false,
    error: 'Too many activation attempts. Please try again later.'
  },
});

// Validation rules
const loginValidation = [
  body('username').notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
];

const registerValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
  body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('password')
    .isLength({ min: 12 }).withMessage('Password must be at least 12 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body('first_name').optional().isString(),
  body('last_name').optional().isString(),
];

const emailValidation = [
  body('email').isEmail().withMessage('Valid email is required'),
];

const resetPasswordValidation = [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 12 }).withMessage('Password must be at least 12 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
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
router.post('/login', authRateLimiter, loginValidation, validate, asyncHandler(authController.login));

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', authRateLimiter, registerValidation, validate, asyncHandler(authController.register));

/**
 * GET /api/auth/activate
 * Activate account with token from email
 */
router.get('/activate', asyncHandler(authController.activateAccount));

/**
 * POST /api/auth/resend-activation
 * Resend activation email
 */
router.post('/resend-activation', activationRateLimiter, emailValidation, validate, asyncHandler(authController.resendActivation));

/**
 * POST /api/auth/forgot-password
 * Request password reset
 */
router.post('/forgot-password', authRateLimiter, emailValidation, validate, asyncHandler(authController.forgotPassword));

/**
 * GET /api/auth/validate-reset-token
 * Validate a password reset token
 */
router.get('/validate-reset-token', asyncHandler(authController.validateResetToken));

/**
 * POST /api/auth/reset-password
 * Reset password with token
 */
router.post('/reset-password', authRateLimiter, resetPasswordValidation, validate, asyncHandler(authController.resetPassword));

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
