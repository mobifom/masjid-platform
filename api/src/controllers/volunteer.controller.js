/**
 * Volunteer Controller
 * Handles volunteer registration and management
 */

const { query, queryOne, insert } = require('../config/database');
const { ApiError } = require('../middleware/errorHandler');

/**
 * Register as a volunteer
 */
async function registerVolunteer(req, res) {
  const user = req.user;
  const {
    first_name,
    last_name,
    email,
    phone,
    areas_of_interest,
    availability,
    skills,
    experience,
    message,
  } = req.body;

  // Validation
  if (!first_name || !last_name) {
    throw ApiError.badRequest('First name and last name are required');
  }

  if (!email) {
    throw ApiError.badRequest('Email is required');
  }

  if (!phone) {
    throw ApiError.badRequest('Phone number is required');
  }

  if (!areas_of_interest || areas_of_interest.length === 0) {
    throw ApiError.badRequest('Please select at least one area of interest');
  }

  if (!availability || availability.length === 0) {
    throw ApiError.badRequest('Please select your availability');
  }

  // Check if user already registered as volunteer
  const existingVolunteer = await queryOne(
    `SELECT id, status FROM volunteers WHERE user_id = ? OR email = ?`,
    [user.uid, email]
  );

  if (existingVolunteer) {
    if (existingVolunteer.status === 'withdrawn') {
      // Allow re-registration if previously withdrawn
      await query(
        `UPDATE volunteers
         SET first_name = ?, last_name = ?, email = ?, phone = ?,
             areas_of_interest = ?, availability = ?, skills = ?, experience = ?, message = ?,
             status = 'pending', updated_at = NOW()
         WHERE id = ?`,
        [
          first_name, last_name, email, phone,
          JSON.stringify(areas_of_interest), JSON.stringify(availability),
          skills || null, experience || null, message || null,
          existingVolunteer.id,
        ]
      );

      return res.json({
        success: true,
        message: 'Volunteer registration resubmitted successfully',
        volunteer: {
          id: existingVolunteer.id,
          first_name,
          last_name,
          email,
          areas_of_interest,
          availability,
          status: 'pending',
        },
      });
    }

    throw ApiError.conflict('You are already registered as a volunteer');
  }

  // Insert volunteer registration
  const volunteerId = await insert(
    `INSERT INTO volunteers
     (user_id, first_name, last_name, email, phone, areas_of_interest, availability, skills, experience, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
    [
      user.uid,
      first_name,
      last_name,
      email,
      phone,
      JSON.stringify(areas_of_interest),
      JSON.stringify(availability),
      skills || null,
      experience || null,
      message || null,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Volunteer registration submitted successfully',
    volunteer: {
      id: volunteerId,
      first_name,
      last_name,
      email,
      areas_of_interest,
      availability,
      status: 'pending',
    },
  });
}

/**
 * Get user's volunteer status
 */
async function getVolunteerStatus(req, res) {
  const user = req.user;

  const volunteer = await queryOne(
    `SELECT id, first_name, last_name, email, phone, areas_of_interest, availability,
            skills, experience, message, status, approved_at, created_at
     FROM volunteers
     WHERE user_id = ?`,
    [user.uid]
  );

  if (!volunteer) {
    return res.json({
      success: true,
      is_volunteer: false,
      volunteer: null,
    });
  }

  res.json({
    success: true,
    is_volunteer: volunteer.status === 'approved',
    volunteer: {
      id: volunteer.id,
      first_name: volunteer.first_name,
      last_name: volunteer.last_name,
      email: volunteer.email,
      phone: volunteer.phone,
      areas_of_interest: JSON.parse(volunteer.areas_of_interest || '[]'),
      availability: JSON.parse(volunteer.availability || '[]'),
      skills: volunteer.skills,
      experience: volunteer.experience,
      message: volunteer.message,
      status: volunteer.status,
      approved_at: volunteer.approved_at,
      created_at: volunteer.created_at,
    },
  });
}

/**
 * Update volunteer profile
 */
async function updateVolunteer(req, res) {
  const user = req.user;
  const {
    phone,
    areas_of_interest,
    availability,
    skills,
    experience,
  } = req.body;

  const volunteer = await queryOne(
    `SELECT id, status FROM volunteers WHERE user_id = ?`,
    [user.uid]
  );

  if (!volunteer) {
    throw ApiError.notFound('Volunteer registration not found');
  }

  if (volunteer.status === 'withdrawn') {
    throw ApiError.badRequest('Cannot update a withdrawn volunteer registration. Please register again.');
  }

  await query(
    `UPDATE volunteers
     SET phone = COALESCE(?, phone),
         areas_of_interest = COALESCE(?, areas_of_interest),
         availability = COALESCE(?, availability),
         skills = COALESCE(?, skills),
         experience = COALESCE(?, experience),
         updated_at = NOW()
     WHERE id = ?`,
    [
      phone || null,
      areas_of_interest ? JSON.stringify(areas_of_interest) : null,
      availability ? JSON.stringify(availability) : null,
      skills || null,
      experience || null,
      volunteer.id,
    ]
  );

  res.json({
    success: true,
    message: 'Volunteer profile updated successfully',
  });
}

/**
 * Withdraw volunteer registration
 */
async function withdrawVolunteer(req, res) {
  const user = req.user;

  const volunteer = await queryOne(
    `SELECT id, status FROM volunteers WHERE user_id = ?`,
    [user.uid]
  );

  if (!volunteer) {
    throw ApiError.notFound('Volunteer registration not found');
  }

  if (volunteer.status === 'withdrawn') {
    throw ApiError.badRequest('You have already withdrawn your volunteer registration');
  }

  await query(
    `UPDATE volunteers SET status = 'withdrawn', updated_at = NOW() WHERE id = ?`,
    [volunteer.id]
  );

  res.json({
    success: true,
    message: 'Volunteer registration withdrawn successfully',
  });
}

/**
 * Get volunteer form options (areas of interest, availability)
 */
async function getFormOptions(req, res) {
  // Default options - can be customized per organization
  const areasOfInterest = [
    { id: 'events', label: 'Event Organization' },
    { id: 'teaching', label: 'Teaching & Education' },
    { id: 'youth', label: 'Youth Programs' },
    { id: 'outreach', label: 'Community Outreach' },
    { id: 'maintenance', label: 'Facility Maintenance' },
    { id: 'media', label: 'Media & Communications' },
    { id: 'fundraising', label: 'Fundraising' },
    { id: 'administration', label: 'Administration' },
  ];

  const availabilityOptions = [
    { id: 'weekday_morning', label: 'Weekday Mornings' },
    { id: 'weekday_afternoon', label: 'Weekday Afternoons' },
    { id: 'weekday_evening', label: 'Weekday Evenings' },
    { id: 'weekend_morning', label: 'Weekend Mornings' },
    { id: 'weekend_afternoon', label: 'Weekend Afternoons' },
    { id: 'weekend_evening', label: 'Weekend Evenings' },
    { id: 'flexible', label: 'Flexible' },
  ];

  res.json({
    success: true,
    areas_of_interest: areasOfInterest,
    availability_options: availabilityOptions,
  });
}

module.exports = {
  registerVolunteer,
  getVolunteerStatus,
  updateVolunteer,
  withdrawVolunteer,
  getFormOptions,
};
