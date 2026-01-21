/**
 * Donations Controller
 * Handles donation registration and management with multiple payment methods
 */

const { query, queryOne, insert } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { v4: uuidv4 } = require('uuid');

// NZ Banks list
const NZ_BANKS = {
  anz: 'ANZ',
  asb: 'ASB',
  bnz: 'BNZ',
  westpac: 'Westpac',
  kiwibank: 'Kiwibank',
  tsb: 'TSB',
  sbs: 'SBS Bank',
  cooperative: 'Co-operative Bank',
  heartland: 'Heartland Bank',
  rabobank: 'Rabobank',
};

// Donation frequencies
const DONATION_FREQUENCIES = {
  daily: 'Daily',
  weekly: 'Weekly',
  'bi-weekly': 'Bi-weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

// Donation purposes
const DONATION_PURPOSES = [
  { id: 'general', label: 'General Donation' },
  { id: 'zakat', label: 'Zakat' },
  { id: 'sadaqah', label: 'Sadaqah' },
  { id: 'masjid', label: 'Masjid Maintenance' },
  { id: 'education', label: 'Education Programs' },
];

// Get organization bank details from environment or config
const getOrganizationBankDetails = () => ({
  bank: process.env.BANK_NAME || 'ANZ',
  account_name: process.env.BANK_ACCOUNT_NAME || 'Organization Name',
  account_number: process.env.BANK_ACCOUNT_NUMBER || '00-0000-0000000-00',
});

/**
 * Get donation form options
 */
async function getFormOptions(req, res) {
  // Get organization-specific settings if available
  let purposes = DONATION_PURPOSES;
  let suggestedAmounts = [10, 20, 50, 100, 200, 500];

  const settings = await queryOne(
    `SELECT purposes, suggested_amounts FROM organization_donation_settings LIMIT 1`
  );

  if (settings) {
    if (settings.purposes) {
      try {
        purposes = JSON.parse(settings.purposes);
      } catch (e) {}
    }
    if (settings.suggested_amounts) {
      try {
        suggestedAmounts = JSON.parse(settings.suggested_amounts);
      } catch (e) {}
    }
  }

  res.json({
    success: true,
    banks: NZ_BANKS,
    frequencies: DONATION_FREQUENCIES,
    purposes,
    suggested_amounts: suggestedAmounts,
    organization_bank_details: getOrganizationBankDetails(),
    payment_methods: {
      stripe: !!process.env.STRIPE_SECRET_KEY,
      bank_transfer: true,
      pledge: true,
    },
  });
}

/**
 * Get user's donations
 */
async function getMyDonations(req, res) {
  const user = req.user;

  const donations = await query(
    `SELECT id, type, amount, currency, frequency, donor_bank,
            payment_method, reference_code, purpose, message, status,
            is_anonymous, created_at
     FROM donations
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [user.uid]
  );

  const formattedDonations = donations.map(donation => ({
    id: donation.id,
    type: donation.type,
    amount: parseFloat(donation.amount),
    currency: donation.currency,
    frequency: donation.frequency,
    frequency_label: DONATION_FREQUENCIES[donation.frequency] || null,
    payment_method: donation.payment_method,
    reference_code: donation.reference_code,
    purpose: donation.purpose,
    message: donation.message,
    status: donation.status,
    is_anonymous: !!donation.is_anonymous,
    created_at: donation.created_at,
  }));

  res.json({
    success: true,
    donations: formattedDonations,
    count: formattedDonations.length,
  });
}

/**
 * Register a donation pledge (offline/bank transfer)
 */
async function registerPledge(req, res) {
  const user = req.user;
  const {
    amount,
    type = 'one-time',
    frequency,
    purpose = 'general',
    message,
    is_anonymous = false,
    donor_bank,
    donor_account_number,
  } = req.body;

  // Validation
  if (!amount || parseFloat(amount) < 1) {
    throw ApiError.badRequest('Minimum donation amount is $1.00');
  }

  if (type === 'recurring' && !frequency) {
    throw ApiError.badRequest('Frequency is required for recurring donations');
  }

  // Generate reference code for bank transfers
  const referenceCode = generateReferenceCode();

  const donationId = await insert(
    `INSERT INTO donations
     (user_id, type, amount, currency, frequency, donor_bank, donor_account_number,
      payment_method, reference_code, purpose, message, status, donor_name, donor_email, is_anonymous, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pledge', ?, ?, ?, 'pledged', ?, ?, ?, NOW(), NOW())`,
    [
      user.uid,
      type,
      parseFloat(amount),
      process.env.CURRENCY || 'NZD',
      frequency || null,
      donor_bank || null,
      donor_account_number || null,
      referenceCode,
      purpose,
      message || null,
      is_anonymous ? null : (user.first_name + ' ' + (user.last_name || '')).trim(),
      is_anonymous ? null : user.email,
      is_anonymous ? 1 : 0,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Donation pledge registered successfully',
    donation: {
      id: donationId,
      type,
      amount: parseFloat(amount),
      frequency,
      purpose,
      reference_code: referenceCode,
      status: 'pledged',
    },
    organization_bank_details: getOrganizationBankDetails(),
    instructions: `Please transfer the amount to our bank account using reference: ${referenceCode}`,
  });
}

/**
 * Create Stripe checkout for donation
 */
async function createStripeCheckout(req, res) {
  const user = req.user;
  const {
    amount,
    type = 'one-time',
    frequency,
    purpose = 'general',
    message,
    is_anonymous = false,
  } = req.body;

  if (!process.env.STRIPE_SECRET_KEY) {
    throw ApiError.badRequest('Online payments are not configured');
  }

  if (!amount || parseFloat(amount) < 1) {
    throw ApiError.badRequest('Minimum donation amount is $1.00');
  }

  const donationAmount = parseFloat(amount);
  const currency = (process.env.CURRENCY || 'NZD').toLowerCase();

  try {
    let session;
    const metadata = {
      user_id: user.uid.toString(),
      type,
      purpose,
      message: message || '',
      is_anonymous: is_anonymous ? '1' : '0',
    };

    if (type === 'recurring' && frequency) {
      // Create recurring donation with Stripe subscription
      const priceData = {
        currency,
        unit_amount: Math.round(donationAmount * 100),
        recurring: {
          interval: frequency === 'weekly' ? 'week' : frequency === 'yearly' ? 'year' : 'month',
          interval_count: frequency === 'bi-weekly' ? 2 : 1,
        },
        product_data: {
          name: `Recurring Donation - ${purpose}`,
        },
      };

      session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{
          price_data: priceData,
          quantity: 1,
        }],
        customer_email: user.email,
        success_url: `${process.env.APP_URL || process.env.DRUPAL_BASE_URL}/donation/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.APP_URL || process.env.DRUPAL_BASE_URL}/donation/cancel`,
        metadata: {
          ...metadata,
          frequency,
        },
      });
    } else {
      // One-time donation
      session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency,
            unit_amount: Math.round(donationAmount * 100),
            product_data: {
              name: `Donation - ${purpose}`,
            },
          },
          quantity: 1,
        }],
        customer_email: user.email,
        success_url: `${process.env.APP_URL || process.env.DRUPAL_BASE_URL}/donation/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.APP_URL || process.env.DRUPAL_BASE_URL}/donation/cancel`,
        metadata,
      });
    }

    // Store pending donation
    await insert(
      `INSERT INTO donations
       (user_id, type, amount, currency, frequency, payment_method, stripe_session_id,
        purpose, message, status, donor_name, donor_email, is_anonymous, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'stripe', ?, ?, ?, 'pending', ?, ?, ?, NOW(), NOW())`,
      [
        user.uid,
        type,
        donationAmount,
        currency.toUpperCase(),
        frequency || null,
        session.id,
        purpose,
        message || null,
        is_anonymous ? null : (user.first_name + ' ' + (user.last_name || '')).trim(),
        is_anonymous ? null : user.email,
        is_anonymous ? 1 : 0,
      ]
    );

    res.json({
      success: true,
      checkout_url: session.url,
      session_id: session.id,
    });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    throw ApiError.internal('Failed to create checkout session');
  }
}

/**
 * Handle Stripe webhook for donations
 */
async function handleStripeWebhook(req, res) {
  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(event.data.object);
      break;
    case 'invoice.paid':
      await handleRecurringPayment(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionCancelled(event.data.object);
      break;
  }

  res.json({ received: true });
}

async function handleCheckoutCompleted(session) {
  // Update donation status
  await query(
    `UPDATE donations
     SET status = 'paid', payment_id = ?, stripe_subscription_id = ?, updated_at = NOW()
     WHERE stripe_session_id = ?`,
    [session.payment_intent || session.subscription, session.subscription || null, session.id]
  );
}

async function handleRecurringPayment(invoice) {
  // Log recurring payment
  if (invoice.subscription) {
    const donation = await queryOne(
      `SELECT id, user_id, amount, purpose FROM donations WHERE stripe_subscription_id = ?`,
      [invoice.subscription]
    );

    if (donation) {
      // Could create a donation_payments log table for tracking
      console.log(`Recurring donation payment received: ${donation.id}`);
    }
  }
}

async function handleSubscriptionCancelled(subscription) {
  await query(
    `UPDATE donations
     SET status = 'cancelled', updated_at = NOW()
     WHERE stripe_subscription_id = ?`,
    [subscription.id]
  );
}

/**
 * Cancel a donation (pledge or recurring)
 */
async function cancelDonation(req, res) {
  const user = req.user;
  const { id } = req.params;

  const donation = await queryOne(
    `SELECT id, user_id, status, stripe_subscription_id FROM donations WHERE id = ?`,
    [id]
  );

  if (!donation) {
    throw ApiError.notFound('Donation not found');
  }

  if (donation.user_id !== user.uid) {
    throw ApiError.forbidden('You can only cancel your own donations');
  }

  if (donation.status === 'cancelled') {
    throw ApiError.badRequest('This donation is already cancelled');
  }

  // Cancel Stripe subscription if exists
  if (donation.stripe_subscription_id && process.env.STRIPE_SECRET_KEY) {
    try {
      await stripe.subscriptions.cancel(donation.stripe_subscription_id);
    } catch (error) {
      console.error('Error cancelling Stripe subscription:', error);
    }
  }

  await query(
    `UPDATE donations SET status = 'cancelled', updated_at = NOW() WHERE id = ?`,
    [id]
  );

  res.json({
    success: true,
    message: 'Donation cancelled successfully',
  });
}

/**
 * Helper: Generate unique reference code
 */
function generateReferenceCode() {
  const prefix = process.env.DONATION_REFERENCE_PREFIX || 'DON';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
}

module.exports = {
  getFormOptions,
  getMyDonations,
  registerPledge,
  createStripeCheckout,
  handleStripeWebhook,
  cancelDonation,
};
