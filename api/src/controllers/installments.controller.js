/**
 * Installments Controller
 * Handles installment payment plans for event registrations
 */

const { query, queryOne, insert } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

/**
 * Get user's installment plans
 */
async function getMyInstallments(req, res) {
  const user = req.user;

  const plans = await query(
    `SELECT
      ip.*,
      e.title as event_title,
      fd.field_event_date_value as event_date,
      er.ticket_number
    FROM installment_plans ip
    LEFT JOIN node_field_data e ON ip.event_id = e.nid
    LEFT JOIN node__field_event_date fd ON ip.event_id = fd.entity_id
    LEFT JOIN event_registrations er ON ip.registration_id = er.id
    WHERE ip.user_id = ?
    ORDER BY ip.created_at DESC`,
    [user.uid]
  );

  // Get payments for each plan
  const plansWithPayments = await Promise.all(
    plans.map(async (plan) => {
      const payments = await query(
        `SELECT * FROM installment_payments
         WHERE installment_plan_id = ?
         ORDER BY payment_number ASC`,
        [plan.id]
      );

      return {
        id: plan.id,
        event_id: plan.event_id,
        event_title: plan.event_title,
        event_date: plan.event_date,
        ticket_number: plan.ticket_number,
        total_amount: parseFloat(plan.total_amount),
        amount_per_installment: parseFloat(plan.amount_per_installment),
        currency: plan.currency,
        installment_count: plan.installment_count,
        paid_count: plan.paid_count,
        remaining_count: plan.installment_count - plan.paid_count,
        paid_amount: parseFloat(plan.paid_amount),
        remaining_amount: parseFloat(plan.remaining_amount),
        next_payment_date: plan.next_payment_date,
        status: plan.status,
        payments: payments.map(p => ({
          id: p.id,
          payment_number: p.payment_number,
          amount: parseFloat(p.amount),
          status: p.status,
          due_date: p.due_date,
          paid_date: p.paid_date,
        })),
        created_at: plan.created_at,
      };
    })
  );

  res.json({
    success: true,
    installment_plans: plansWithPayments,
    count: plansWithPayments.length,
  });
}

/**
 * Get specific installment plan details
 */
async function getInstallmentPlan(req, res) {
  const { id } = req.params;
  const user = req.user;

  const plan = await queryOne(
    `SELECT
      ip.*,
      e.title as event_title,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as event_location,
      er.ticket_number,
      er.attendees_count
    FROM installment_plans ip
    LEFT JOIN node_field_data e ON ip.event_id = e.nid
    LEFT JOIN node__field_event_date fd ON ip.event_id = fd.entity_id
    LEFT JOIN node__field_event_location fl ON ip.event_id = fl.entity_id
    LEFT JOIN event_registrations er ON ip.registration_id = er.id
    WHERE ip.id = ?`,
    [id]
  );

  if (!plan) {
    throw ApiError.notFound('Installment plan not found');
  }

  if (plan.user_id !== user.uid) {
    throw ApiError.forbidden('You can only view your own installment plans');
  }

  const payments = await query(
    `SELECT * FROM installment_payments
     WHERE installment_plan_id = ?
     ORDER BY payment_number ASC`,
    [id]
  );

  res.json({
    success: true,
    plan: {
      id: plan.id,
      event_id: plan.event_id,
      event_title: plan.event_title,
      event_date: plan.event_date,
      event_location: plan.event_location,
      ticket_number: plan.ticket_number,
      attendees_count: plan.attendees_count,
      total_amount: parseFloat(plan.total_amount),
      amount_per_installment: parseFloat(plan.amount_per_installment),
      currency: plan.currency,
      installment_count: plan.installment_count,
      paid_count: plan.paid_count,
      remaining_count: plan.installment_count - plan.paid_count,
      paid_amount: parseFloat(plan.paid_amount),
      remaining_amount: parseFloat(plan.remaining_amount),
      next_payment_date: plan.next_payment_date,
      last_payment_date: plan.last_payment_date,
      status: plan.status,
      stripe_subscription_id: plan.stripe_subscription_id,
      payments: payments.map(p => ({
        id: p.id,
        payment_number: p.payment_number,
        amount: parseFloat(p.amount),
        status: p.status,
        due_date: p.due_date,
        paid_date: p.paid_date,
        failure_reason: p.failure_reason,
      })),
      created_at: plan.created_at,
    },
  });
}

/**
 * Get event installment options
 */
async function getEventInstallmentOptions(req, res) {
  const { eventId } = req.params;

  // For Drupal-based events, check installment fields from node fields
  // This assumes installment options are stored in a custom field
  const event = await queryOne(
    `SELECT
      n.nid as id, n.title,
      fp.field_event_price_number as price,
      fie.field_installments_enabled_value as installments_enabled,
      fio.field_installment_options_value as installment_options,
      fim.field_installment_min_amount_value as installment_min_amount
    FROM node_field_data n
    LEFT JOIN node__field_event_price fp ON n.nid = fp.entity_id
    LEFT JOIN node__field_installments_enabled fie ON n.nid = fie.entity_id
    LEFT JOIN node__field_installment_options fio ON n.nid = fio.entity_id
    LEFT JOIN node__field_installment_min_amount fim ON n.nid = fim.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1`,
    [eventId]
  );

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  if (!event.installments_enabled) {
    return res.json({
      success: true,
      installments_enabled: false,
      options: [],
    });
  }

  const price = parseFloat(event.price) || 0;
  const minAmount = parseFloat(event.installment_min_amount) || 50;

  // Parse installment options from JSON
  let options = [];
  try {
    options = JSON.parse(event.installment_options || '[]');
  } catch (e) {
    options = [
      { months: 2, label: '2 Monthly Payments' },
      { months: 3, label: '3 Monthly Payments' },
    ];
  }

  // Calculate amounts for each option
  const calculatedOptions = options.map(opt => ({
    months: opt.months,
    label: opt.label,
    amount_per_payment: Math.ceil((price / opt.months) * 100) / 100,
  }));

  res.json({
    success: true,
    installments_enabled: true,
    event_price: price,
    min_amount: minAmount,
    eligible: price >= minAmount,
    options: calculatedOptions,
  });
}

/**
 * Create installment plan for registration
 */
async function createInstallmentPlan(req, res) {
  const user = req.user;
  const {
    registration_id,
    event_id,
    total_amount,
    installment_count,
  } = req.body;

  // Validation
  if (!registration_id || !event_id || !total_amount || !installment_count) {
    throw ApiError.badRequest('Missing required fields');
  }

  // Verify registration belongs to user
  const registration = await queryOne(
    `SELECT * FROM event_registrations
     WHERE id = ? AND user_id = ?`,
    [registration_id, user.uid]
  );

  if (!registration) {
    throw ApiError.notFound('Registration not found');
  }

  // Calculate installment amount
  const amountPerInstallment = Math.ceil((parseFloat(total_amount) / installment_count) * 100) / 100;

  // Calculate dates
  const startDate = new Date();
  const nextPaymentDate = new Date(startDate);
  nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);

  // Create Stripe subscription if configured
  let stripeSubscriptionId = null;
  let stripeCustomerId = null;

  if (process.env.STRIPE_SECRET_KEY) {
    try {
      // Create or get customer
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          user_id: user.uid.toString(),
        },
      });
      stripeCustomerId = customer.id;

      // Create price for installment
      const price = await stripe.prices.create({
        currency: process.env.CURRENCY || 'nzd',
        unit_amount: Math.round(amountPerInstallment * 100),
        recurring: {
          interval: 'month',
          interval_count: 1,
        },
        product_data: {
          name: `Installment Payment - Registration #${registration_id}`,
        },
      });

      // Create subscription
      const subscription = await stripe.subscriptions.create({
        customer: customer.id,
        items: [{ price: price.id }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
        metadata: {
          registration_id: registration_id.toString(),
          event_id: event_id.toString(),
        },
      });

      stripeSubscriptionId = subscription.id;
    } catch (error) {
      console.error('Stripe subscription creation error:', error);
      // Continue without Stripe - manual tracking
    }
  }

  // Insert plan
  const planId = await insert(
    `INSERT INTO installment_plans
     (user_id, event_id, registration_id,
      total_amount, installment_count, amount_per_installment, currency,
      paid_count, paid_amount, remaining_amount,
      stripe_subscription_id, stripe_customer_id,
      status, next_payment_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0.00, ?, ?, ?, 'active', ?, NOW(), NOW())`,
    [
      user.uid, event_id, registration_id,
      total_amount, installment_count, amountPerInstallment, process.env.CURRENCY || 'NZD',
      total_amount,
      stripeSubscriptionId, stripeCustomerId,
      formatDate(nextPaymentDate),
    ]
  );

  // Create payment schedule entries
  let paymentDate = new Date(startDate);
  for (let i = 1; i <= installment_count; i++) {
    await insert(
      `INSERT INTO installment_payments
       (installment_plan_id, payment_number, amount, currency, due_date, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [planId, i, amountPerInstallment, process.env.CURRENCY || 'NZD', formatDate(paymentDate)]
    );
    paymentDate.setMonth(paymentDate.getMonth() + 1);
  }

  // Update registration payment status
  await query(
    `UPDATE event_registrations
     SET payment_status = 'installment', installment_plan_id = ?
     WHERE id = ?`,
    [planId, registration_id]
  );

  res.status(201).json({
    success: true,
    message: 'Installment plan created successfully',
    plan: {
      id: planId,
      total_amount: parseFloat(total_amount),
      amount_per_installment: amountPerInstallment,
      installment_count: installment_count,
      next_payment_date: formatDate(nextPaymentDate),
      stripe_subscription_id: stripeSubscriptionId,
    },
  });
}

/**
 * Cancel installment plan
 */
async function cancelInstallmentPlan(req, res) {
  const { id } = req.params;
  const user = req.user;
  const { reason } = req.body;

  const plan = await queryOne(
    `SELECT * FROM installment_plans WHERE id = ?`,
    [id]
  );

  if (!plan) {
    throw ApiError.notFound('Installment plan not found');
  }

  if (plan.user_id !== user.uid) {
    throw ApiError.forbidden('You can only cancel your own installment plans');
  }

  if (plan.status === 'cancelled') {
    throw ApiError.badRequest('This plan is already cancelled');
  }

  if (plan.status === 'completed') {
    throw ApiError.badRequest('Cannot cancel a completed plan');
  }

  // Cancel Stripe subscription if exists
  if (plan.stripe_subscription_id && process.env.STRIPE_SECRET_KEY) {
    try {
      await stripe.subscriptions.cancel(plan.stripe_subscription_id);
    } catch (error) {
      console.error('Error cancelling Stripe subscription:', error);
    }
  }

  // Update plan status
  await query(
    `UPDATE installment_plans
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = ?`,
    [id]
  );

  // Cancel pending payments
  await query(
    `UPDATE installment_payments
     SET status = 'cancelled', updated_at = NOW()
     WHERE installment_plan_id = ? AND status = 'pending'`,
    [id]
  );

  res.json({
    success: true,
    message: 'Installment plan cancelled successfully',
  });
}

/**
 * Handle Stripe webhook for installment payments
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
    case 'invoice.paid':
      await handleInvoicePaid(event.data.object);
      break;
    case 'invoice.payment_failed':
      await handleInvoicePaymentFailed(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionCancelled(event.data.object);
      break;
  }

  res.json({ received: true });
}

/**
 * Handle successful invoice payment
 */
async function handleInvoicePaid(invoice) {
  const subscriptionId = invoice.subscription;

  const plan = await queryOne(
    `SELECT * FROM installment_plans WHERE stripe_subscription_id = ?`,
    [subscriptionId]
  );

  if (!plan) return;

  // Find next pending payment
  const pendingPayment = await queryOne(
    `SELECT * FROM installment_payments
     WHERE installment_plan_id = ? AND status = 'pending'
     ORDER BY payment_number ASC
     LIMIT 1`,
    [plan.id]
  );

  if (pendingPayment) {
    // Mark payment as paid
    await query(
      `UPDATE installment_payments
       SET status = 'paid',
           paid_date = CURDATE(),
           stripe_invoice_id = ?,
           stripe_payment_intent_id = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [invoice.id, invoice.payment_intent, pendingPayment.id]
    );

    // Update plan
    const paidCount = plan.paid_count + 1;
    const paidAmount = parseFloat(plan.paid_amount) + parseFloat(pendingPayment.amount);
    const remainingAmount = parseFloat(plan.total_amount) - paidAmount;
    const newStatus = paidCount >= plan.installment_count ? 'completed' : 'active';

    let nextPaymentDate = null;
    if (paidCount < plan.installment_count) {
      nextPaymentDate = new Date();
      nextPaymentDate.setMonth(nextPaymentDate.getMonth() + 1);
    }

    await query(
      `UPDATE installment_plans
       SET paid_count = ?,
           paid_amount = ?,
           remaining_amount = ?,
           status = ?,
           next_payment_date = ?,
           last_payment_date = CURDATE(),
           updated_at = NOW()
       WHERE id = ?`,
      [paidCount, paidAmount, remainingAmount, newStatus, nextPaymentDate ? formatDate(nextPaymentDate) : null, plan.id]
    );
  }
}

/**
 * Handle failed invoice payment
 */
async function handleInvoicePaymentFailed(invoice) {
  const subscriptionId = invoice.subscription;

  const plan = await queryOne(
    `SELECT * FROM installment_plans WHERE stripe_subscription_id = ?`,
    [subscriptionId]
  );

  if (!plan) return;

  // Find next pending payment
  const pendingPayment = await queryOne(
    `SELECT * FROM installment_payments
     WHERE installment_plan_id = ? AND status = 'pending'
     ORDER BY payment_number ASC
     LIMIT 1`,
    [plan.id]
  );

  if (pendingPayment) {
    await query(
      `UPDATE installment_payments
       SET status = 'failed',
           failure_reason = ?,
           updated_at = NOW()
       WHERE id = ?`,
      [invoice.last_payment_error?.message || 'Payment failed', pendingPayment.id]
    );

    await query(
      `UPDATE installment_plans SET status = 'defaulted', updated_at = NOW() WHERE id = ?`,
      [plan.id]
    );
  }
}

/**
 * Handle subscription cancellation
 */
async function handleSubscriptionCancelled(subscription) {
  await query(
    `UPDATE installment_plans
     SET status = 'cancelled', updated_at = NOW()
     WHERE stripe_subscription_id = ?`,
    [subscription.id]
  );
}

// Helper functions
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

module.exports = {
  getMyInstallments,
  getInstallmentPlan,
  getEventInstallmentOptions,
  createInstallmentPlan,
  cancelInstallmentPlan,
  handleStripeWebhook,
};
