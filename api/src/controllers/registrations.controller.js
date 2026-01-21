/**
 * Registrations Controller
 */

const { query, queryOne } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');

/**
 * Get user's event registrations
 */
async function getUserRegistrations(req, res) {
  const user = req.user;

  const registrations = await query(`
    SELECT
      ws.sid as submission_id,
      ws.created as registration_date,
      d_event_id.value as event_id,
      d_title.value as event_title,
      d_date.value as event_date,
      d_location.value as event_location,
      d_fname.value as first_name,
      d_lname.value as last_name,
      d_email.value as email,
      d_guests.value as number_of_guests,
      d_include.value as include_primary,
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
    LEFT JOIN webform_submission_data d_include ON ws.sid = d_include.sid AND d_include.name = 'include_primary'
    LEFT JOIN webform_submission_data d_checkin ON ws.sid = d_checkin.sid AND d_checkin.name = 'checked_in'
    LEFT JOIN webform_submission_data d_checkin_time ON ws.sid = d_checkin_time.sid AND d_checkin_time.name = 'check_in_time'
    WHERE ws.webform_id = 'event_registration'
      AND (ws.uid = ? OR d_email.value = ?)
    ORDER BY ws.created DESC
  `, [user.uid, user.email]);

  // Categorize into upcoming and past
  const now = new Date();
  const upcoming = [];
  const past = [];

  const ticketPrefix = process.env.TICKET_PREFIX || 'TKT';
  for (const reg of registrations) {
    const year = new Date().getFullYear();
    const ticketNumber = `${ticketPrefix}-${year}-${reg.event_id}-${reg.submission_id}`;

    const registrationData = {
      submission_id: reg.submission_id,
      ticket_number: ticketNumber,
      event_id: reg.event_id,
      event_title: reg.event_title,
      event_date: reg.event_date,
      event_location: reg.event_location,
      first_name: reg.first_name,
      last_name: reg.last_name,
      number_of_guests: parseInt(reg.number_of_guests) || 0,
      checked_in: reg.checked_in === '1',
      check_in_time: reg.check_in_time,
      registration_date: reg.registration_date,
    };

    if (reg.event_date) {
      const eventDate = new Date(reg.event_date);
      if (eventDate > now) {
        upcoming.push(registrationData);
      } else {
        past.push(registrationData);
      }
    } else {
      past.push(registrationData);
    }
  }

  res.json({
    success: true,
    upcoming,
    past,
    total: registrations.length,
  });
}

/**
 * Get single registration details
 */
async function getRegistration(req, res) {
  const { id } = req.params;
  const user = req.user;

  const registration = await queryOne(`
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
      d_mobile.value as mobile,
      d_guests.value as number_of_guests,
      d_include.value as include_primary,
      d_guest_details.value as guest_details,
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
    LEFT JOIN webform_submission_data d_mobile ON ws.sid = d_mobile.sid AND d_mobile.name = 'mobile'
    LEFT JOIN webform_submission_data d_guests ON ws.sid = d_guests.sid AND d_guests.name = 'number_of_guests'
    LEFT JOIN webform_submission_data d_include ON ws.sid = d_include.sid AND d_include.name = 'include_primary'
    LEFT JOIN webform_submission_data d_guest_details ON ws.sid = d_guest_details.sid AND d_guest_details.name = 'guest_details'
    LEFT JOIN webform_submission_data d_checkin ON ws.sid = d_checkin.sid AND d_checkin.name = 'checked_in'
    LEFT JOIN webform_submission_data d_checkin_time ON ws.sid = d_checkin_time.sid AND d_checkin_time.name = 'check_in_time'
    WHERE ws.sid = ?
      AND ws.webform_id = 'event_registration'
  `, [id]);

  if (!registration) {
    throw ApiError.notFound('Registration not found');
  }

  // Verify ownership
  if (registration.uid !== user.uid && registration.email !== user.email) {
    throw ApiError.forbidden('You do not have access to this registration');
  }

  const year = new Date().getFullYear();
  const ticketPrefix = process.env.TICKET_PREFIX || 'TKT';
  const ticketNumber = `${ticketPrefix}-${year}-${registration.event_id}-${registration.submission_id}`;

  let guestDetails = [];
  try {
    guestDetails = JSON.parse(registration.guest_details || '[]');
  } catch (e) {
    guestDetails = [];
  }

  res.json({
    success: true,
    registration: {
      submission_id: registration.submission_id,
      ticket_number: ticketNumber,
      event_id: registration.event_id,
      event_title: registration.event_title,
      event_date: registration.event_date,
      event_location: registration.event_location,
      first_name: registration.first_name,
      last_name: registration.last_name,
      email: registration.email,
      mobile: registration.mobile,
      number_of_guests: parseInt(registration.number_of_guests) || 0,
      guest_details: guestDetails,
      checked_in: registration.checked_in === '1',
      check_in_time: registration.check_in_time,
      registration_date: registration.registration_date,
    },
  });
}

module.exports = {
  getUserRegistrations,
  getRegistration,
};
