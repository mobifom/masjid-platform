/**
 * Organizations Routes
 *
 * Public and admin routes for organization management
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * GET /api/organizations
 * List all active organizations (public)
 */
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(`
      SELECT
        id, uuid, slug, name, short_name, description, type,
        email, phone, website,
        address_city, address_country,
        latitude, longitude,
        branding,
        app_name, app_scheme,
        created_at
      FROM organizations
      WHERE status = 'active'
      ORDER BY name ASC
    `);

    // Parse branding JSON
    const organizations = rows.map(org => {
      if (org.branding && typeof org.branding === 'string') {
        try {
          org.branding = JSON.parse(org.branding);
        } catch (e) {
          org.branding = {};
        }
      }
      return org;
    });

    res.json({ organizations });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/nearby
 * Find organizations near a location
 */
router.get('/nearby', async (req, res, next) => {
  try {
    const { lat, lng, radius = 50 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'lat and lng required' });
    }

    // Haversine formula for distance
    const [rows] = await pool.execute(`
      SELECT
        id, uuid, slug, name, short_name, description,
        address_city, address_country,
        latitude, longitude,
        branding,
        (6371 * acos(
          cos(radians(?)) * cos(radians(latitude)) *
          cos(radians(longitude) - radians(?)) +
          sin(radians(?)) * sin(radians(latitude))
        )) AS distance
      FROM organizations
      WHERE status = 'active'
        AND latitude IS NOT NULL
        AND longitude IS NOT NULL
      HAVING distance < ?
      ORDER BY distance ASC
      LIMIT 20
    `, [lat, lng, lat, radius]);

    res.json({ organizations: rows });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/search
 * Search organizations by name or location
 */
router.get('/search', async (req, res, next) => {
  try {
    const { q, city, country } = req.query;

    let query = `
      SELECT
        id, uuid, slug, name, short_name, description,
        address_city, address_country,
        branding
      FROM organizations
      WHERE status = 'active'
    `;
    const params = [];

    if (q) {
      query += ` AND (name LIKE ? OR short_name LIKE ? OR description LIKE ?)`;
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    if (city) {
      query += ` AND address_city LIKE ?`;
      params.push(`%${city}%`);
    }

    if (country) {
      query += ` AND (address_country LIKE ? OR address_country_code = ?)`;
      params.push(`%${country}%`, country.toUpperCase());
    }

    query += ` ORDER BY name ASC LIMIT 50`;

    const [rows] = await pool.execute(query, params);
    res.json({ organizations: rows });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/organizations/:slug
 * Get organization details by slug
 */
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;

    const [rows] = await pool.execute(`
      SELECT
        id, uuid, slug, name, short_name, legal_name, description, type,
        timezone, locale, currency,
        email, phone, website,
        address_street, address_city, address_state, address_postcode,
        address_country, address_country_code,
        latitude, longitude,
        branding, features,
        bank_name, bank_account_name, bank_account_number, bank_reference,
        social_facebook, social_instagram, social_twitter, social_youtube,
        masjid_guid,
        app_name, app_scheme,
        created_at
      FROM organizations
      WHERE (slug = ? OR uuid = ?) AND status = 'active'
    `, [slug, slug]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    const org = rows[0];

    // Parse JSON fields
    if (org.branding && typeof org.branding === 'string') {
      try { org.branding = JSON.parse(org.branding); } catch (e) { org.branding = {}; }
    }
    if (org.features && typeof org.features === 'string') {
      try { org.features = JSON.parse(org.features); } catch (e) { org.features = {}; }
    }

    res.json({ organization: org });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/organizations/register
 * Register a new organization (requires approval)
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      short_name,
      email,
      phone,
      website,
      type = 'masjid',
      address_street,
      address_city,
      address_state,
      address_postcode,
      address_country,
      address_country_code,
      timezone = 'UTC',
      currency = 'USD',
      admin_email,
      admin_name,
      admin_password
    } = req.body;

    // Validation
    if (!name || !short_name || !email || !admin_email || !admin_password) {
      return res.status(400).json({
        error: 'Missing required fields',
        required: ['name', 'short_name', 'email', 'admin_email', 'admin_password']
      });
    }

    // Generate slug from short_name
    const slug = short_name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    // Check if slug exists
    const [existing] = await pool.execute(
      'SELECT id FROM organizations WHERE slug = ?',
      [slug]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Organization slug already exists' });
    }

    const uuid = uuidv4();

    // Default branding
    const branding = JSON.stringify({
      colors: {
        primary: '#1B5E20',
        secondary: '#4CAF50',
        accent: '#FFC107'
      }
    });

    // Default features
    const features = JSON.stringify({
      events: { enabled: true },
      prayerTimes: { enabled: true },
      donations: { enabled: true },
      volunteers: { enabled: true }
    });

    // Insert organization (pending status)
    const [result] = await pool.execute(`
      INSERT INTO organizations (
        uuid, slug, name, short_name, email, phone, website, type,
        address_street, address_city, address_state, address_postcode,
        address_country, address_country_code,
        timezone, currency,
        branding, features,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [
      uuid, slug, name, short_name, email, phone, website, type,
      address_street, address_city, address_state, address_postcode,
      address_country, address_country_code,
      timezone, currency,
      branding, features
    ]);

    const orgId = result.insertId;

    // Create admin user
    const bcrypt = require('bcrypt');
    const hashedPassword = await bcrypt.hash(admin_password, 10);
    const userUuid = uuidv4();

    await pool.execute(`
      INSERT INTO users (
        organization_id, uuid, email, username, password_hash,
        first_name, role, status, email_verified_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'admin', 'active', NOW())
    `, [orgId, userUuid, admin_email, admin_email, hashedPassword, admin_name]);

    res.status(201).json({
      message: 'Organization registered successfully. Pending approval.',
      organization: {
        id: orgId,
        uuid,
        slug,
        name,
        status: 'pending'
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
