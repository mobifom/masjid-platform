/**
 * Payments Routes
 * Handles payment verification and webhooks
 */

const express = require('express');
const router = express.Router();

const paymentsController = require('../controllers/payments.controller');
const { optionalAuth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/payments/verify
 * Verify a Stripe checkout session and complete registration
 */
router.get('/verify', optionalAuth, asyncHandler(paymentsController.verifyPayment));

/**
 * GET /api/payments/status
 * Get payment status for a session
 */
router.get('/status', optionalAuth, asyncHandler(paymentsController.getPaymentStatus));

/**
 * GET /api/payments/success
 * Web redirect endpoint for Stripe success - redirects to mobile app deep link
 */
router.get('/success', (req, res) => {
  const { session_id } = req.query;
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const orgName = process.env.ORG_NAME || 'Masjid Platform';
  const deepLink = `${mobileScheme}://payment-success${session_id ? `?session_id=${session_id}` : ''}`;

  // Serve an HTML page that redirects to the app
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Payment Successful - Redirecting...</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          background: linear-gradient(135deg, #1a5f2a 0%, #2d8a3e 100%);
          color: white;
          text-align: center;
          padding: 20px;
        }
        .container {
          max-width: 400px;
        }
        .icon {
          font-size: 64px;
          margin-bottom: 20px;
        }
        h1 {
          font-size: 24px;
          margin-bottom: 10px;
        }
        p {
          font-size: 16px;
          opacity: 0.9;
          margin-bottom: 30px;
        }
        .button {
          display: inline-block;
          background: white;
          color: #1a5f2a;
          padding: 14px 28px;
          border-radius: 8px;
          text-decoration: none;
          font-weight: 600;
          font-size: 16px;
        }
        .loading {
          margin-top: 20px;
          font-size: 14px;
          opacity: 0.8;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="icon">✓</div>
        <h1>Payment Successful!</h1>
        <p>Your payment has been processed. Redirecting you back to the app...</p>
        <a href="${deepLink}" class="button">Open App</a>
        <p class="loading">If you're not redirected automatically, tap the button above.</p>
      </div>
      <script>
        // Try to redirect immediately
        window.location.href = "${deepLink}";

        // Fallback: try again after a short delay
        setTimeout(function() {
          window.location.href = "${deepLink}";
        }, 1000);
      </script>
    </body>
    </html>
  `);
});

/**
 * GET /api/payments/cancel
 * Web redirect endpoint for Stripe cancel - redirects to mobile app deep link
 */
router.get('/cancel', (req, res) => {
  const mobileScheme = process.env.MOBILE_SCHEME || 'app';
  const deepLink = `${mobileScheme}://payment-cancel`;

  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Payment Cancelled - Redirecting...</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          margin: 0;
          background: #f5f5f5;
          color: #333;
          text-align: center;
          padding: 20px;
        }
        .container {
          max-width: 400px;
        }
        .icon {
          font-size: 64px;
          margin-bottom: 20px;
        }
        h1 {
          font-size: 24px;
          margin-bottom: 10px;
        }
        p {
          font-size: 16px;
          color: #666;
          margin-bottom: 30px;
        }
        .button {
          display: inline-block;
          background: #1a5f2a;
          color: white;
          padding: 14px 28px;
          border-radius: 8px;
          text-decoration: none;
          font-weight: 600;
          font-size: 16px;
        }
        .loading {
          margin-top: 20px;
          font-size: 14px;
          color: #999;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="icon">✕</div>
        <h1>Payment Cancelled</h1>
        <p>Your payment was not completed. You can try again from the app.</p>
        <a href="${deepLink}" class="button">Return to App</a>
        <p class="loading">If you're not redirected automatically, tap the button above.</p>
      </div>
      <script>
        window.location.href = "${deepLink}";
        setTimeout(function() {
          window.location.href = "${deepLink}";
        }, 1000);
      </script>
    </body>
    </html>
  `);
});

/**
 * POST /api/payments/webhook
 * Handle Stripe webhooks
 * Note: This endpoint needs raw body for signature verification
 */
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  asyncHandler(paymentsController.handleWebhook)
);

module.exports = router;
