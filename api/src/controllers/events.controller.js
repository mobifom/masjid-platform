/**
 * Events Controller
 */

const { query, queryOne, insert } = require('../config/database');
const { createCheckoutSession } = require('../config/stripe');
const { ApiError } = require('../middleware/errorHandler');
const { format, isAfter, parseISO } = require('date-fns');
const { notifyNewEvent } = require('../services/notification.service');
const { sendNewEventEmail } = require('../services/email.service');
const { calculateEventPrice, getDiscountInfo } = require('../services/discount.service');

const DRUPAL_BASE_URL = process.env.DRUPAL_BASE_URL || 'http://localhost:8080';

/**
 * List upcoming events
 */
async function listEvents(req, res) {
  const { page = 1, limit = 20, category } = req.query;
  const offset = (page - 1) * limit;

  // Build query for published events
  let sql = `
    SELECT
      n.nid as id,
      n.title,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as location,
      fc.field_event_capacity_value as capacity,
      fi.field_event_image_target_id as image_id,
      fs.field_event_summary_value as summary,
      fp.field_event_price_number as price
    FROM node_field_data n
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    LEFT JOIN node__field_event_location fl ON n.nid = fl.entity_id
    LEFT JOIN node__field_event_capacity fc ON n.nid = fc.entity_id
    LEFT JOIN node__field_event_image fi ON n.nid = fi.entity_id
    LEFT JOIN node__field_event_summary fs ON n.nid = fs.entity_id
    LEFT JOIN node__field_event_price fp ON n.nid = fp.entity_id
    WHERE n.type = 'event'
      AND n.status = 1
      AND fd.field_event_date_value > NOW()
    ORDER BY fd.field_event_date_value ASC
    LIMIT ? OFFSET ?
  `;

  const events = await query(sql, [parseInt(limit), parseInt(offset)]);

  // Get registration counts for each event
  const eventsWithCounts = await Promise.all(
    events.map(async (event) => {
      const registrationCount = await getRegistrationCount(event.id);
      const available = event.capacity ? event.capacity - registrationCount : null;
      const isSoldOut = event.capacity && registrationCount >= event.capacity;

      // Get image URL if available (return relative path only)
      let imageUrl = null;
      if (event.image_id) {
        const imageFile = await queryOne(`
          SELECT fm.uri FROM file_managed fm WHERE fm.fid = ?
        `, [event.image_id]);
        if (imageFile) {
          imageUrl = imageFile.uri.replace('public://', '/sites/default/files/');
        }
      }

      // Determine if event is free based on price
      const price = event.price ? parseFloat(event.price) : 0;
      const isFree = price === 0;

      return {
        id: event.id,
        title: event.title,
        date: event.event_date,
        location: event.location,
        summary: event.summary,
        image_url: imageUrl,
        capacity: event.capacity || null,
        registered_count: registrationCount,
        available,
        is_sold_out: isSoldOut,
        is_free: isFree,
        price: price,
        registration_open: !isSoldOut,
      };
    })
  );

  // Get total count
  const countResult = await queryOne(`
    SELECT COUNT(*) as total
    FROM node_field_data n
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    WHERE n.type = 'event'
      AND n.status = 1
      AND fd.field_event_date_value > NOW()
  `);

  res.json({
    success: true,
    events: eventsWithCounts,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: countResult?.total || 0,
      pages: Math.ceil((countResult?.total || 0) / limit),
    },
  });
}

/**
 * Get single event details
 */
async function getEvent(req, res) {
  const { id } = req.params;

  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      nb.body_value as description,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as location,
      fc.field_event_capacity_value as capacity,
      fi.field_event_image_target_id as image_id,
      fs.field_event_summary_value as summary,
      fp.field_event_price_number as price,
      fed.field_event_details_value as details,
      fdc.field_event_disclaimer_value as disclaimer,
      fde.field_discount_enabled_value as discount_enabled,
      fdm.field_discount_mode_value as discount_mode,
      ftd.field_tiered_discounts_value as tiered_discounts,
      fbt.field_bulk_threshold_value as bulk_discount_threshold,
      fbp.field_bulk_percent_value as bulk_discount_percent,
      fie.field_installments_enabled_value as installments_enabled,
      fio.field_installment_options_value as installment_options,
      fim.field_installment_min_amount_value as installment_min_amount
    FROM node_field_data n
    LEFT JOIN node__body nb ON n.nid = nb.entity_id
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    LEFT JOIN node__field_event_location fl ON n.nid = fl.entity_id
    LEFT JOIN node__field_event_capacity fc ON n.nid = fc.entity_id
    LEFT JOIN node__field_event_image fi ON n.nid = fi.entity_id
    LEFT JOIN node__field_event_summary fs ON n.nid = fs.entity_id
    LEFT JOIN node__field_event_price fp ON n.nid = fp.entity_id
    LEFT JOIN node__field_event_details fed ON n.nid = fed.entity_id
    LEFT JOIN node__field_event_disclaimer fdc ON n.nid = fdc.entity_id
    LEFT JOIN node__field_discount_enabled fde ON n.nid = fde.entity_id
    LEFT JOIN node__field_discount_mode fdm ON n.nid = fdm.entity_id
    LEFT JOIN node__field_tiered_discounts ftd ON n.nid = ftd.entity_id
    LEFT JOIN node__field_bulk_threshold fbt ON n.nid = fbt.entity_id
    LEFT JOIN node__field_bulk_percent fbp ON n.nid = fbp.entity_id
    LEFT JOIN node__field_installments_enabled fie ON n.nid = fie.entity_id
    LEFT JOIN node__field_installment_options fio ON n.nid = fio.entity_id
    LEFT JOIN node__field_installment_min_amount fim ON n.nid = fim.entity_id
    WHERE n.nid = ?
      AND n.type = 'event'
      AND n.status = 1
  `, [id]);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const registrationCount = await getRegistrationCount(id);
  const available = event.capacity ? event.capacity - registrationCount : null;
  const isSoldOut = event.capacity && registrationCount >= event.capacity;

  // Get image URL if available (return relative path only)
  let imageUrl = null;
  if (event.image_id) {
    const imageFile = await queryOne(`
      SELECT fm.uri FROM file_managed fm WHERE fm.fid = ?
    `, [event.image_id]);
    if (imageFile) {
      imageUrl = imageFile.uri.replace('public://', '/sites/default/files/');
    }
  }

  // Determine if event is free based on price
  const price = event.price ? parseFloat(event.price) : 0;
  const isFree = price === 0;

  // Strip HTML tags from disclaimer for mobile display
  let disclaimer = null;
  if (event.disclaimer) {
    disclaimer = event.disclaimer.replace(/<[^>]*>/g, '').trim();
  }

  // Get discount info
  const discountInfo = getDiscountInfo({
    discount_enabled: event.discount_enabled,
    discount_mode: event.discount_mode,
    tiered_discounts: event.tiered_discounts,
    bulk_discount_threshold: event.bulk_discount_threshold,
    bulk_discount_percent: event.bulk_discount_percent,
  });

  // Get installment info
  let installmentInfo = null;
  if (event.installments_enabled && price > 0) {
    const minAmount = parseFloat(event.installment_min_amount) || 50;
    let options = [];
    try {
      options = JSON.parse(event.installment_options || '[]');
    } catch (e) {
      options = [
        { months: 2, label: '2 Monthly Payments' },
        { months: 3, label: '3 Monthly Payments' },
      ];
    }

    installmentInfo = {
      enabled: true,
      min_amount: minAmount,
      eligible: price >= minAmount,
      options: options.map(opt => ({
        months: opt.months,
        label: opt.label,
        amount_per_payment: Math.ceil((price / opt.months) * 100) / 100,
      })),
    };
  }

  res.json({
    success: true,
    event: {
      id: event.id,
      title: event.title,
      description: event.description || event.details,
      summary: event.summary,
      date: event.event_date,
      location: event.location,
      image_url: imageUrl,
      capacity: event.capacity || null,
      registered_count: registrationCount,
      available,
      is_sold_out: isSoldOut,
      is_free: isFree,
      price: price,
      registration_open: !isSoldOut,
      disclaimer: disclaimer,
      discount: discountInfo,
      installments: installmentInfo,
    },
  });
}

/**
 * Check event availability
 */
async function checkAvailability(req, res) {
  const { id } = req.params;
  const { tickets = 1 } = req.query;
  const requestedTickets = parseInt(tickets);

  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      fc.field_event_capacity_value as capacity
    FROM node_field_data n
    LEFT JOIN node__field_event_capacity fc ON n.nid = fc.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1
  `, [id]);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const registrationCount = await getRegistrationCount(id);
  const capacity = event.capacity || null;
  const available = capacity ? capacity - registrationCount : null;
  const isSoldOut = capacity && registrationCount >= capacity;
  const canRegister = !capacity || (available && available >= requestedTickets);

  res.json({
    success: true,
    capacity,
    registered: registrationCount,
    available,
    has_capacity: !isSoldOut,
    is_sold_out: isSoldOut,
    requested: requestedTickets,
    can_register: canRegister,
    message: isSoldOut
      ? 'This event is sold out'
      : !canRegister
        ? `Only ${available} ticket(s) remaining`
        : `${available || 'Unlimited'} ticket(s) available`,
  });
}

/**
 * Register for a free event
 */
async function registerForEvent(req, res) {
  const { id } = req.params;
  const user = req.user;
  const {
    first_name,
    last_name,
    email,
    mobile,
    number_of_guests = 0,
    guest_details = [],
    include_primary = true,
  } = req.body;

  // Get event details
  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as location,
      fc.field_event_capacity_value as capacity
    FROM node_field_data n
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    LEFT JOIN node__field_event_location fl ON n.nid = fl.entity_id
    LEFT JOIN node__field_event_capacity fc ON n.nid = fc.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1
  `, [id]);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  // Calculate total attendees
  const totalAttendees = (include_primary ? 1 : 0) + parseInt(number_of_guests);

  if (totalAttendees < 1) {
    throw ApiError.badRequest('At least one attendee is required');
  }

  // Check availability
  const registrationCount = await getRegistrationCount(id);
  if (event.capacity && (registrationCount + totalAttendees) > event.capacity) {
    throw ApiError.conflict('Not enough tickets available');
  }

  // Check if user is already registered for this event
  const existingRegistration = await queryOne(`
    SELECT ws.sid
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event ON ws.sid = d_event.sid AND d_event.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_email ON ws.sid = d_email.sid AND d_email.name = 'email'
    WHERE ws.webform_id = 'event_registration'
      AND d_event.value = ?
      AND (ws.uid = ? OR d_email.value = ?)
    LIMIT 1
  `, [id.toString(), user.uid, email || user.email]);

  if (existingRegistration) {
    throw ApiError.conflict('You are already registered for this event');
  }

  // Create webform submission
  const timestamp = Math.floor(Date.now() / 1000);
  const webformId = 'event_registration';

  // Insert submission
  const submissionId = await insert(`
    INSERT INTO webform_submission
    (webform_id, uuid, entity_type, entity_id, uid, langcode, uri, remote_addr, current_page, token, in_draft, created, completed, changed, locked)
    VALUES (?, UUID(), 'node', ?, ?, 'en', '', ?, '', UUID(), 0, ?, ?, ?, 0)
  `, [webformId, id, user.uid, req.ip || '', timestamp, timestamp, timestamp]);

  // Insert submission data
  const dataToInsert = [
    { name: 'first_name', value: first_name || user.username },
    { name: 'last_name', value: last_name || '' },
    { name: 'email', value: email || user.email },
    { name: 'mobile', value: mobile || '' },
    { name: 'event_node_id', value: id.toString() },
    { name: 'event_title', value: event.title },
    { name: 'event_date', value: event.event_date },
    { name: 'event_location', value: event.location || '' },
    { name: 'number_of_guests', value: number_of_guests.toString() },
    { name: 'include_primary', value: include_primary ? '1' : '0' },
    { name: 'total_attendees', value: totalAttendees.toString() },
    { name: 'guest_details', value: JSON.stringify(guest_details) },
    { name: 'registration_source', value: 'mobile_app' },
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
  const ticketNumber = `${ticketPrefix}-${year}-${id}-${submissionId}`;

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    registration: {
      submission_id: submissionId,
      ticket_number: ticketNumber,
      event_id: id,
      event_title: event.title,
      event_date: event.event_date,
      location: event.location,
      total_attendees: totalAttendees,
    },
  });
}

/**
 * Create Stripe checkout session for paid event
 */
async function createCheckout(req, res) {
  const { id } = req.params;
  const user = req.user;
  const {
    first_name,
    last_name,
    email,
    mobile,
    number_of_guests = 0,
    guest_details = [],
    include_primary = true,
    platform = 'mobile', // 'web' or 'ios' or 'android'
  } = req.body;

  // Get event details with price
  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as location,
      fc.field_event_capacity_value as capacity,
      fp.field_event_price_number as price
    FROM node_field_data n
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    LEFT JOIN node__field_event_location fl ON n.nid = fl.entity_id
    LEFT JOIN node__field_event_capacity fc ON n.nid = fc.entity_id
    LEFT JOIN node__field_event_price fp ON n.nid = fp.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1
  `, [id]);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const price = event.price ? parseFloat(event.price) : 0;
  if (price === 0) {
    throw ApiError.badRequest('This is a free event. Use the registration endpoint instead.');
  }

  // Calculate total attendees
  const totalAttendees = (include_primary ? 1 : 0) + parseInt(number_of_guests);

  if (totalAttendees < 1) {
    throw ApiError.badRequest('At least one attendee is required');
  }

  // Check availability
  const registrationCount = await getRegistrationCount(id);
  if (event.capacity && (registrationCount + totalAttendees) > event.capacity) {
    throw ApiError.conflict('Not enough tickets available');
  }

  // Check if user is already registered for this event
  const existingRegistration = await queryOne(`
    SELECT ws.sid
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event ON ws.sid = d_event.sid AND d_event.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_email ON ws.sid = d_email.sid AND d_email.name = 'email'
    WHERE ws.webform_id = 'event_registration'
      AND d_event.value = ?
      AND (ws.uid = ? OR d_email.value = ?)
    LIMIT 1
  `, [id.toString(), user.uid, email || user.email]);

  if (existingRegistration) {
    throw ApiError.conflict('You are already registered for this event');
  }

  const totalAmount = price * totalAttendees;

  // Store registration data in session/cache for after payment
  const pendingRegistration = {
    event_id: id,
    user_id: user.uid,
    first_name: first_name || user.username,
    last_name: last_name || '',
    email: email || user.email,
    mobile: mobile || '',
    number_of_guests,
    include_primary,
    total_attendees: totalAttendees,
    guest_details,
    event_title: event.title,
    event_date: event.event_date,
    event_location: event.location || '',
    price: price,
    total_amount: totalAmount,
    timestamp: Date.now(),
  };

  try {
    // Create Stripe checkout session
    const session = await createCheckoutSession({
      eventId: id,
      eventTitle: event.title,
      pricePerPerson: price,
      quantity: totalAttendees,
      customerEmail: email || user.email,
      platform: platform, // Pass platform to determine return URLs
      metadata: {
        event_id: id.toString(),
        user_id: user.uid.toString(),
        total_attendees: totalAttendees.toString(),
        registration_data: JSON.stringify(pendingRegistration),
      },
    });

    res.json({
      success: true,
      checkout_url: session.url,
      session_id: session.sessionId,
      total_amount: totalAmount,
      currency: 'NZD',
    });
  } catch (error) {
    console.error('Stripe checkout error:', error.message);
    console.error('Stripe error details:', error.raw || error);
    throw ApiError.internal(`Failed to create checkout session: ${error.message}`);
  }
}

/**
 * Helper: Get registration count for an event
 */
async function getRegistrationCount(eventId) {
  const result = await queryOne(`
    SELECT COALESCE(SUM(
      CASE
        WHEN d_include.value = '1' THEN 1 + COALESCE(CAST(d_guests.value AS UNSIGNED), 0)
        ELSE COALESCE(CAST(d_guests.value AS UNSIGNED), 0)
      END
    ), 0) as total
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event ON ws.sid = d_event.sid AND d_event.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_guests ON ws.sid = d_guests.sid AND d_guests.name = 'number_of_guests'
    LEFT JOIN webform_submission_data d_include ON ws.sid = d_include.sid AND d_include.name = 'include_primary'
    WHERE ws.webform_id = 'event_registration'
      AND d_event.value = ?
  `, [eventId.toString()]);

  return parseInt(result?.total) || 0;
}

/**
 * Notify users when an event is activated/published
 * This endpoint can be called from Drupal when an event status changes to active
 */
async function notifyEventActivated(req, res) {
  const { event_id, send_email = true } = req.body;

  if (!event_id) {
    throw ApiError.badRequest('Event ID is required');
  }

  // Get event details
  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      fd.field_event_date_value as event_date,
      fl.field_event_location_value as location,
      fs.field_event_summary_value as summary,
      nb.body_value as description
    FROM node_field_data n
    LEFT JOIN node__field_event_date fd ON n.nid = fd.entity_id
    LEFT JOIN node__field_event_location fl ON n.nid = fl.entity_id
    LEFT JOIN node__field_event_summary fs ON n.nid = fs.entity_id
    LEFT JOIN node__body nb ON n.nid = nb.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1
  `, [event_id]);

  if (!event) {
    throw ApiError.notFound('Event not found or not active');
  }

  // Send push notification to all users with events enabled
  const pushResult = await notifyNewEvent({
    id: event.id,
    title: event.title,
  });

  // Send email notifications if requested
  let emailsSent = 0;
  let emailsFailed = 0;

  if (send_email) {
    try {
      // Get users with event notifications enabled
      const users = await query(`
        SELECT DISTINCT u.mail as email, u.name as username
        FROM users_field_data u
        LEFT JOIN nsia_notification_preferences np ON u.uid = np.uid
        WHERE u.status = 1
          AND u.mail IS NOT NULL
          AND u.mail != ''
          AND (np.events_enabled = 1 OR np.events_enabled IS NULL)
      `);

      // Strip HTML tags from description for email
      let description = event.summary || event.description || '';
      description = description.replace(/<[^>]*>/g, '').trim().substring(0, 200);

      for (const user of users) {
        try {
          await sendNewEventEmail({
            email: user.email,
            username: user.username,
            event: {
              id: event.id,
              title: event.title,
              date: event.event_date,
              location: event.location,
              description: description,
            },
          });
          emailsSent++;
        } catch (err) {
          console.error(`Failed to send event email to ${user.email}:`, err.message);
          emailsFailed++;
        }
      }
    } catch (err) {
      console.error('Error sending event notification emails:', err.message);
    }
  }

  // Log the notification
  const timestamp = Math.floor(Date.now() / 1000);
  await insert(`
    INSERT INTO nsia_notification_log
    (notification_type, reference_type, reference_id, title, body, recipients_count, sent_count, failed_count, created)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    'event_activated',
    'event',
    event.id,
    'New Event: ' + event.title,
    event.summary || '',
    pushResult.sent + pushResult.failed + emailsSent + emailsFailed,
    pushResult.sent + emailsSent,
    pushResult.failed + emailsFailed,
    timestamp,
  ]);

  res.json({
    success: true,
    message: 'Event activation notifications sent',
    event: {
      id: event.id,
      title: event.title,
    },
    stats: {
      push: { sent: pushResult.sent, failed: pushResult.failed },
      email: { sent: emailsSent, failed: emailsFailed },
    },
  });
}

/**
 * Calculate event price with discounts
 */
async function calculatePrice(req, res) {
  const { id } = req.params;
  const { attendee_count = 1 } = req.query;

  const event = await queryOne(`
    SELECT
      n.nid as id,
      n.title,
      fp.field_event_price_number as price,
      fde.field_discount_enabled_value as discount_enabled,
      fdm.field_discount_mode_value as discount_mode,
      ftd.field_tiered_discounts_value as tiered_discounts,
      fbt.field_bulk_threshold_value as bulk_discount_threshold,
      fbp.field_bulk_percent_value as bulk_discount_percent
    FROM node_field_data n
    LEFT JOIN node__field_event_price fp ON n.nid = fp.entity_id
    LEFT JOIN node__field_discount_enabled fde ON n.nid = fde.entity_id
    LEFT JOIN node__field_discount_mode fdm ON n.nid = fdm.entity_id
    LEFT JOIN node__field_tiered_discounts ftd ON n.nid = ftd.entity_id
    LEFT JOIN node__field_bulk_threshold fbt ON n.nid = fbt.entity_id
    LEFT JOIN node__field_bulk_percent fbp ON n.nid = fbp.entity_id
    WHERE n.nid = ? AND n.type = 'event' AND n.status = 1
  `, [id]);

  if (!event) {
    throw ApiError.notFound('Event not found');
  }

  const price = event.price ? parseFloat(event.price) : 0;

  // Parse tiered discounts
  let tieredDiscounts = {};
  try {
    tieredDiscounts = event.tiered_discounts ? JSON.parse(event.tiered_discounts) : {};
  } catch (e) {
    tieredDiscounts = {};
  }

  const priceBreakdown = calculateEventPrice({
    basePrice: price,
    attendeeCount: parseInt(attendee_count),
    discountEnabled: !!event.discount_enabled,
    discountMode: event.discount_mode || 'tiered',
    tieredDiscounts,
    bulkThreshold: parseInt(event.bulk_discount_threshold) || 0,
    bulkPercent: parseFloat(event.bulk_discount_percent) || 0,
    currency: process.env.CURRENCY || 'NZD',
  });

  res.json({
    success: true,
    event_id: event.id,
    event_title: event.title,
    base_price: price,
    attendee_count: parseInt(attendee_count),
    ...priceBreakdown,
  });
}

module.exports = {
  listEvents,
  getEvent,
  checkAvailability,
  registerForEvent,
  createCheckout,
  notifyEventActivated,
  calculatePrice,
};
