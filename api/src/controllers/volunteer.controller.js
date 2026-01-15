/**
 * Volunteer Controller
 * Handles volunteer registration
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
    `SELECT id FROM nsia_volunteer WHERE uid = ? OR email = ?`,
    [user.uid, email]
  );

  if (existingVolunteer) {
    throw ApiError.conflict('You are already registered as a volunteer');
  }

  const timestamp = Math.floor(Date.now() / 1000);

  // Insert volunteer registration
  const volunteerId = await insert(
    `INSERT INTO nsia_volunteer
     (uid, first_name, last_name, email, phone, areas_of_interest, availability, skills, message, status, created, changed)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [
      user.uid,
      first_name,
      last_name,
      email,
      phone,
      JSON.stringify(areas_of_interest),
      JSON.stringify(availability),
      skills || '',
      message || '',
      timestamp,
      timestamp,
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
    `SELECT id, first_name, last_name, email, phone, areas_of_interest, availability, skills, status, created
     FROM nsia_volunteer
     WHERE uid = ?`,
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
    is_volunteer: true,
    volunteer: {
      id: volunteer.id,
      first_name: volunteer.first_name,
      last_name: volunteer.last_name,
      email: volunteer.email,
      phone: volunteer.phone,
      areas_of_interest: JSON.parse(volunteer.areas_of_interest || '[]'),
      availability: JSON.parse(volunteer.availability || '[]'),
      skills: volunteer.skills,
      status: volunteer.status,
      created: volunteer.created,
    },
  });
}

module.exports = {
  registerVolunteer,
  getVolunteerStatus,
};
