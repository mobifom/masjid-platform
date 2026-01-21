/**
 * Tickets Controller
 */

const { query, queryOne, update } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');
const QRCode = require('qrcode');

/**
 * Generate ticket number
 */
function generateTicketNumber(eventId, submissionId) {
  const year = new Date().getFullYear();
  const ticketPrefix = process.env.TICKET_PREFIX || 'TKT';
  return `${ticketPrefix}-${year}-${eventId}-${submissionId}`;
}

/**
 * Get ticket details
 */
async function getTicket(req, res) {
  const { id } = req.params;
  const user = req.user;

  const ticket = await queryOne(`
    SELECT
      ws.sid as submission_id,
      ws.uid,
      ws.created as registration_date,
      d_event_id.value as event_id,
      d_title.value as event_title,
      d_date.value as event_date,
      d_location.value as event_location,
      d_fname.value as first_name,
      d_lname.value as last_name,
      d_email.value as email,
      d_guests.value as number_of_guests,
      d_checkin.value as checked_in,
      d_checkin_time.value as check_in_time
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event_id ON ws.sid = d_event_id.sid AND d_event_id.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_title ON ws.sid = d_title.sid AND d_title.name = 'event_title'
    LEFT JOIN webform_submission_data d_date ON ws.sid = d_date.sid AND d_date.name = 'event_date'
    LEFT JOIN webform_submission_data d_location ON ws.sid = d_location.sid AND d_location.name = 'event_location'
    LEFT JOIN webform_submission_data d_fname ON ws.sid = d_fname.sid AND d_fname.name = 'first_name'
    LEFT JOIN webform_submission_data d_lname ON ws.sid = d_lname.sid AND d_lname.name = 'last_name'
    LEFT JOIN webform_submission_data d_email ON ws.sid = d_email.sid AND d_email.name = 'email'
    LEFT JOIN webform_submission_data d_guests ON ws.sid = d_guests.sid AND d_guests.name = 'number_of_guests'
    LEFT JOIN webform_submission_data d_checkin ON ws.sid = d_checkin.sid AND d_checkin.name = 'checked_in'
    LEFT JOIN webform_submission_data d_checkin_time ON ws.sid = d_checkin_time.sid AND d_checkin_time.name = 'check_in_time'
    WHERE ws.sid = ?
      AND ws.webform_id = 'event_registration'
  `, [id]);

  if (!ticket) {
    throw ApiError.notFound('Ticket not found');
  }

  // Verify ownership
  if (ticket.uid !== user.uid && ticket.email !== user.email) {
    throw ApiError.forbidden('You do not have access to this ticket');
  }

  const ticketNumber = generateTicketNumber(ticket.event_id, ticket.submission_id);

  // Generate QR code data URL
  const qrData = JSON.stringify({
    ticket_number: ticketNumber,
    submission_id: ticket.submission_id,
    event_id: ticket.event_id,
  });

  const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
    width: 300,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  });

  res.json({
    success: true,
    ticket: {
      ticket_number: ticketNumber,
      submission_id: ticket.submission_id,
      event_id: ticket.event_id,
      event_title: ticket.event_title,
      event_date: ticket.event_date,
      event_location: ticket.event_location,
      attendee_name: `${ticket.first_name} ${ticket.last_name}`,
      number_of_guests: parseInt(ticket.number_of_guests) || 0,
      checked_in: ticket.checked_in === '1',
      check_in_time: ticket.check_in_time,
      qr_code: qrCodeDataUrl,
    },
  });
}

/**
 * Get QR code image for ticket
 */
async function getTicketQR(req, res) {
  const { id } = req.params;
  const user = req.user;

  const ticket = await queryOne(`
    SELECT
      ws.sid as submission_id,
      ws.uid,
      d_event_id.value as event_id,
      d_email.value as email
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event_id ON ws.sid = d_event_id.sid AND d_event_id.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_email ON ws.sid = d_email.sid AND d_email.name = 'email'
    WHERE ws.sid = ?
      AND ws.webform_id = 'event_registration'
  `, [id]);

  if (!ticket) {
    throw ApiError.notFound('Ticket not found');
  }

  // Verify ownership
  if (ticket.uid !== user.uid && ticket.email !== user.email) {
    throw ApiError.forbidden('You do not have access to this ticket');
  }

  const ticketNumber = generateTicketNumber(ticket.event_id, ticket.submission_id);

  const qrData = JSON.stringify({
    ticket_number: ticketNumber,
    submission_id: ticket.submission_id,
    event_id: ticket.event_id,
  });

  // Generate QR code as PNG buffer
  const qrBuffer = await QRCode.toBuffer(qrData, {
    type: 'png',
    width: 400,
    margin: 2,
  });

  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Disposition', `inline; filename="ticket-${ticketNumber}.png"`);
  res.send(qrBuffer);
}

/**
 * Verify ticket (for check-in staff)
 */
async function verifyTicket(req, res) {
  const { id } = req.params;
  const { mark_checked_in } = req.body;

  const ticket = await queryOne(`
    SELECT
      ws.sid as submission_id,
      d_event_id.value as event_id,
      d_title.value as event_title,
      d_fname.value as first_name,
      d_lname.value as last_name,
      d_guests.value as number_of_guests,
      d_checkin.value as checked_in,
      d_checkin_time.value as check_in_time
    FROM webform_submission ws
    LEFT JOIN webform_submission_data d_event_id ON ws.sid = d_event_id.sid AND d_event_id.name = 'event_node_id'
    LEFT JOIN webform_submission_data d_title ON ws.sid = d_title.sid AND d_title.name = 'event_title'
    LEFT JOIN webform_submission_data d_fname ON ws.sid = d_fname.sid AND d_fname.name = 'first_name'
    LEFT JOIN webform_submission_data d_lname ON ws.sid = d_lname.sid AND d_lname.name = 'last_name'
    LEFT JOIN webform_submission_data d_guests ON ws.sid = d_guests.sid AND d_guests.name = 'number_of_guests'
    LEFT JOIN webform_submission_data d_checkin ON ws.sid = d_checkin.sid AND d_checkin.name = 'checked_in'
    LEFT JOIN webform_submission_data d_checkin_time ON ws.sid = d_checkin_time.sid AND d_checkin_time.name = 'check_in_time'
    WHERE ws.sid = ?
      AND ws.webform_id = 'event_registration'
  `, [id]);

  if (!ticket) {
    throw ApiError.notFound('Ticket not found');
  }

  const ticketNumber = generateTicketNumber(ticket.event_id, ticket.submission_id);
  const alreadyCheckedIn = ticket.checked_in === '1';

  // Mark as checked in if requested
  if (mark_checked_in && !alreadyCheckedIn) {
    const checkInTime = new Date().toISOString();

    // Update checked_in status
    await query(`
      INSERT INTO webform_submission_data (webform_id, sid, name, value, delta)
      VALUES ('event_registration', ?, 'checked_in', '1', 0)
      ON DUPLICATE KEY UPDATE value = '1'
    `, [id]);

    // Update check_in_time
    await query(`
      INSERT INTO webform_submission_data (webform_id, sid, name, value, delta)
      VALUES ('event_registration', ?, 'check_in_time', ?, 0)
      ON DUPLICATE KEY UPDATE value = VALUES(value)
    `, [id, checkInTime]);

    res.json({
      success: true,
      valid: true,
      ticket: {
        ticket_number: ticketNumber,
        event_title: ticket.event_title,
        attendee_name: `${ticket.first_name} ${ticket.last_name}`,
        number_of_guests: parseInt(ticket.number_of_guests) || 0,
        checked_in: true,
        check_in_time: checkInTime,
        message: 'Successfully checked in',
      },
    });
  } else {
    res.json({
      success: true,
      valid: true,
      ticket: {
        ticket_number: ticketNumber,
        event_title: ticket.event_title,
        attendee_name: `${ticket.first_name} ${ticket.last_name}`,
        number_of_guests: parseInt(ticket.number_of_guests) || 0,
        checked_in: alreadyCheckedIn,
        check_in_time: ticket.check_in_time,
        message: alreadyCheckedIn ? 'Already checked in' : 'Valid ticket',
      },
    });
  }
}

module.exports = {
  getTicket,
  getTicketQR,
  verifyTicket,
};
