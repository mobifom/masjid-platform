/**
 * Stripe Payment Configuration
 */

const Stripe = require('stripe');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

// API base URL for Stripe redirect endpoints
const apiBaseUrl = process.env.API_BASE_URL || `http://localhost:${process.env.PORT || 3001}`;

const stripeConfig = {
  currency: process.env.STRIPE_CURRENCY || 'nzd',
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  // Use web redirect endpoints that then redirect to mobile app deep links
  successUrl: process.env.STRIPE_SUCCESS_URL || `${apiBaseUrl}/api/payments/success`,
  cancelUrl: process.env.STRIPE_CANCEL_URL || `${apiBaseUrl}/api/payments/cancel`,
};

/**
 * Get return URLs based on platform
 */
function getReturnUrls(platform) {
  // For web, use web URLs that the browser can handle
  // For mobile, use API redirect endpoints that then redirect to deep links
  if (platform === 'web') {
    // Web app URL - will handle payment verification in the browser
    const webAppUrl = process.env.WEB_APP_URL || 'http://localhost:8081';
    return {
      successUrl: `${webAppUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${webAppUrl}/payment-cancel`,
    };
  }

  // Mobile - use API redirect endpoints
  return {
    successUrl: `${stripeConfig.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: stripeConfig.cancelUrl,
  };
}

/**
 * Create a checkout session for event payment
 */
async function createCheckoutSession({
  eventId,
  eventTitle,
  pricePerPerson,
  quantity,
  customerId,
  customerEmail,
  platform = 'mobile',
  metadata = {},
}) {
  const returnUrls = getReturnUrls(platform);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: stripeConfig.currency,
          product_data: {
            name: eventTitle,
            description: `Event Registration - ${quantity} attendee(s)`,
          },
          unit_amount: Math.round(pricePerPerson * 100), // Convert to cents
        },
        quantity,
      },
    ],
    mode: 'payment',
    success_url: returnUrls.successUrl,
    cancel_url: returnUrls.cancelUrl,
    customer_email: customerEmail,
    metadata: {
      event_id: eventId,
      quantity: quantity.toString(),
      platform: platform,
      ...metadata,
    },
    payment_intent_data: {
      metadata: {
        event_id: eventId,
        quantity: quantity.toString(),
        ...metadata,
      },
    },
  });

  return {
    sessionId: session.id,
    url: session.url,
  };
}

/**
 * Retrieve a checkout session
 */
async function getCheckoutSession(sessionId) {
  return stripe.checkout.sessions.retrieve(sessionId, {
    expand: ['payment_intent', 'customer'],
  });
}

/**
 * Verify Stripe webhook signature
 */
function constructWebhookEvent(payload, signature) {
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    stripeConfig.webhookSecret
  );
}

/**
 * Create a customer in Stripe
 */
async function createCustomer(email, name, metadata = {}) {
  return stripe.customers.create({
    email,
    name,
    metadata,
  });
}

/**
 * Get or create a Stripe customer by email
 */
async function getOrCreateCustomer(email, name) {
  const existingCustomers = await stripe.customers.list({
    email,
    limit: 1,
  });

  if (existingCustomers.data.length > 0) {
    return existingCustomers.data[0];
  }

  return createCustomer(email, name);
}

/**
 * Refund a payment
 */
async function refundPayment(paymentIntentId, reason = 'requested_by_customer') {
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    reason,
  });
}

/**
 * Check if Stripe is configured
 */
function isConfigured() {
  return !!process.env.STRIPE_SECRET_KEY;
}

/**
 * Get publishable key for client-side
 */
function getPublishableKey() {
  return process.env.STRIPE_PUBLISHABLE_KEY;
}

module.exports = {
  stripe,
  stripeConfig,
  createCheckoutSession,
  getCheckoutSession,
  constructWebhookEvent,
  createCustomer,
  getOrCreateCustomer,
  refundPayment,
  isConfigured,
  getPublishableKey,
};
