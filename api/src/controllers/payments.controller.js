/**
 * Payments Controller
 * Handles Stripe payment verification and completion
 */

const { query, queryOne, insert } = require('../config/database');
const { getCheckoutSession, constructWebhookEvent } = require('../config/stripe');
const { ApiError } = require('../middleware/errorHandler');
const { notifyPaymentConfirmation } = require('../services/notification.service');

/**
 * Verify a Stripe checkout session and complete registration
 */
async function verifyPayment(req, res) {
  const { session_id } = req.query;

  if (!session_id) {
    throw ApiError.badRequest('Session ID is required');
  }

  try {
    // Retrieve the checkout session from Stripe
    const session = await getCheckoutSession(session_id);

    if (!session) {
      throw ApiError.notFound('Payment session not found');
    }

    // Check payment status
    if (session.payment_status !== 'paid') {
      return res.json({
        success: false,
        status: 'pending',
        message: 'Payment has not been completed',
      });
    }

    // Extract registration data from metadata
    const registrationData = session.metadata.registration_data
      ? JSON.parse(session.metadata.registration_data)
      : null;

    if (!registrationData) {
      throw ApiError.badRequest('Registration data not found in session');
    }

    // Check if registration already exists for this session
    const existingRegistration = await queryOne(`
      SELECT ws.sid
      FROM webform_submission ws
      INNER JOIN webform_submission_data wsd ON ws.sid = wsd.sid
      WHERE wsd.name = 'stripe_session_id' AND wsd.value = ?
    `, [session_id]);

    if (existingRegistration) {
      // Registration already completed - return success with existing data
      const ticketPrefix = process.env.TICKET_PREFIX || 'TKT';
      const ticketNumber = `${ticketPrefix}-${new Date().getFullYear()}-${registrationData.event_id}-${existingRegistration.sid}`;

      return res.json({
        success: true,
        status: 'completed',
        message: 'Registration already completed',
        registration: {
          submission_id: existingRegistration.sid,
          ticket_number: ticketNumber,
          event_id: parseInt(registrationData.event_id),
          event_title: registrationData.event_title,
          event_date: registrationData.event_date,
          location: registrationData.event_location,
          total_attendees: registrationData.total_attendees,
          amount_paid: session.amount_total / 100, // Convert from cents
        },
      });
    }

    // Create the registration since payment is confirmed
    const timestamp = Math.floor(Date.now() / 1000);
    const webformId = 'event_registration';

    // Insert submission
    const submissionId = await insert(`
      INSERT INTO webform_submission
      (webform_id, uuid, entity_type, entity_id, uid, langcode, uri, remote_addr, current_page, token, in_draft, created, completed, changed, locked)
      VALUES (?, UUID(), 'node', ?, ?, 'en', '', ?, '', UUID(), 0, ?, ?, ?, 0)
    `, [
      webformId,
      registrationData.event_id,
      registrationData.user_id,
      req.ip || '',
      timestamp,
      timestamp,
      timestamp
    ]);

    // Insert submission data
    const dataToInsert = [
      { name: 'first_name', value: registrationData.first_name },
      { name: 'last_name', value: registrationData.last_name },
      { name: 'email', value: registrationData.email },
      { name: 'mobile', value: registrationData.mobile || '' },
      { name: 'event_node_id', value: registrationData.event_id.toString() },
      { name: 'event_title', value: registrationData.event_title },
      { name: 'event_date', value: registrationData.event_date },
      { name: 'event_location', value: registrationData.event_location || '' },
      { name: 'number_of_guests', value: registrationData.number_of_guests.toString() },
      { name: 'include_primary', value: registrationData.include_primary ? '1' : '0' },
      { name: 'total_attendees', value: registrationData.total_attendees.toString() },
      { name: 'guest_details', value: JSON.stringify(registrationData.guest_details || []) },
      { name: 'registration_source', value: 'mobile_app' },
      { name: 'payment_status', value: 'paid' },
      { name: 'stripe_session_id', value: session_id },
      { name: 'stripe_payment_intent', value: session.payment_intent?.id || session.payment_intent || '' },
      { name: 'amount_paid', value: (session.amount_total / 100).toString() },
    ];

    for (let i = 0; i < dataToInsert.length; i++) {
      await insert(`
        INSERT INTO webform_submission_data
        (webform_id, sid, name, property, delta, value)
        VALUES (?, ?, ?, '', 0, ?)
      `, [webformId, submissionId, dataToInsert[i].name, dataToInsert[i].value]);
    }

    // Generate ticket number
    const year = new Date().getFullYear();
    const ticketPrefix = process.env.TICKET_PREFIX || 'TKT';
    const ticketNumber = `${ticketPrefix}-${year}-${registrationData.event_id}-${submissionId}`;

    // Send push notification for payment confirmation
    try {
      await notifyPaymentConfirmation(registrationData.user_id, {
        id: registrationData.event_id,
        title: registrationData.event_title,
      });
    } catch (notifyError) {
      console.error('Failed to send payment notification:', notifyError);
      // Don't fail the request if notification fails
    }

    res.json({
      success: true,
      status: 'completed',
      message: 'Payment verified and registration completed',
      registration: {
        submission_id: submissionId,
        ticket_number: ticketNumber,
        event_id: parseInt(registrationData.event_id),
        event_title: registrationData.event_title,
        event_date: registrationData.event_date,
        location: registrationData.event_location,
        total_attendees: registrationData.total_attendees,
        amount_paid: session.amount_total / 100,
      },
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    if (error instanceof ApiError) {
      throw error;
    }
    throw ApiError.internal('Failed to verify payment');
  }
}

/**
 * Get payment status for a session
 */
async function getPaymentStatus(req, res) {
  const { session_id } = req.query;

  if (!session_id) {
    throw ApiError.badRequest('Session ID is required');
  }

  try {
    const session = await getCheckoutSession(session_id);

    if (!session) {
      throw ApiError.notFound('Payment session not found');
    }

    res.json({
      success: true,
      status: session.payment_status,
      amount_total: session.amount_total / 100,
      currency: session.currency?.toUpperCase(),
      customer_email: session.customer_email,
    });
  } catch (error) {
    console.error('Get payment status error:', error);
    if (error instanceof ApiError) {
      throw error;
    }
    throw ApiError.internal('Failed to get payment status');
  }
}

/**
 * Handle Stripe webhooks
 */
async function handleWebhook(req, res) {
  const signature = req.headers['stripe-signature'];

  if (!signature) {
    throw ApiError.badRequest('Missing Stripe signature');
  }

  try {
    const event = constructWebhookEvent(req.body, signature);

    switch (event.type) {
      case 'checkout.session.completed':
        // Payment succeeded - could trigger additional logic here
        console.log('Checkout session completed:', event.data.object.id);
        break;

      case 'checkout.session.expired':
        // Session expired without payment
        console.log('Checkout session expired:', event.data.object.id);
        break;

      case 'payment_intent.payment_failed':
        // Payment failed
        console.log('Payment failed:', event.data.object.id);
        break;

      default:
        console.log('Unhandled webhook event type:', event.type);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    throw ApiError.badRequest('Webhook signature verification failed');
  }
}

module.exports = {
  verifyPayment,
  getPaymentStatus,
  handleWebhook,
};
