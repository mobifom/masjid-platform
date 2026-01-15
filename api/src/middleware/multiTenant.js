/**
 * Multi-Tenant Middleware
 *
 * Extracts organization context from requests
 *
 * Organization identified by:
 * 1. X-Organization-ID header (UUID or slug)
 * 2. Subdomain
 * 3. JWT token (organization_id)
 */

const { pool } = require('../config/database');

// Organization cache (5 min TTL)
const orgCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;

/**
 * Get organization from cache or database
 */
async function getOrganization(identifier, type = 'slug') {
  const cacheKey = `${type}:${identifier}`;

  // Check cache
  const cached = orgCache.get(cacheKey);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }

  // Query database
  let query;
  if (type === 'id') {
    query = 'SELECT * FROM organizations WHERE id = ? AND status = "active"';
  } else if (type === 'uuid') {
    query = 'SELECT * FROM organizations WHERE uuid = ? AND status = "active"';
  } else {
    query = 'SELECT * FROM organizations WHERE slug = ? AND status = "active"';
  }

  const [rows] = await pool.execute(query, [identifier]);

  if (rows.length === 0) {
    return null;
  }

  const org = rows[0];

  // Parse JSON fields
  try {
    if (org.branding && typeof org.branding === 'string') {
      org.branding = JSON.parse(org.branding);
    }
    if (org.features && typeof org.features === 'string') {
      org.features = JSON.parse(org.features);
    }
  } catch (e) {
    org.branding = {};
    org.features = {};
  }

  // Cache result
  orgCache.set(cacheKey, { data: org, expires: Date.now() + CACHE_TTL });
  orgCache.set(`id:${org.id}`, { data: org, expires: Date.now() + CACHE_TTL });

  return org;
}

/**
 * Clear organization cache
 */
function clearOrgCache(orgId) {
  for (const [key, value] of orgCache.entries()) {
    if (value.data?.id === orgId) {
      orgCache.delete(key);
    }
  }
}

/**
 * Multi-tenant middleware
 */
async function multiTenantMiddleware(req, res, next) {
  try {
    let identifier = null;
    let type = 'slug';

    // 1. Check X-Organization-ID header
    if (req.headers['x-organization-id']) {
      identifier = req.headers['x-organization-id'];
      type = identifier.includes('-') ? 'uuid' : 'slug';
    }

    // 2. Check subdomain
    if (!identifier) {
      const host = req.headers.host || '';
      const parts = host.split('.');
      if (parts.length > 2 && parts[0] !== 'api' && parts[0] !== 'www') {
        identifier = parts[0];
        type = 'slug';
      }
    }

    // 3. Check query param (dev only)
    if (!identifier && req.query.org) {
      identifier = req.query.org;
      type = 'slug';
    }

    // 4. Check JWT (set by auth middleware)
    if (!identifier && req.user?.organization_id) {
      identifier = req.user.organization_id;
      type = 'id';
    }

    if (identifier) {
      const organization = await getOrganization(identifier, type);
      if (organization) {
        req.organization = organization;
        req.organizationId = organization.id;
      }
    }

    next();
  } catch (error) {
    console.error('Multi-tenant middleware error:', error);
    next(error);
  }
}

/**
 * Require organization context
 */
function requireOrganization(req, res, next) {
  if (!req.organization) {
    return res.status(400).json({
      error: 'Organization required',
      message: 'Provide X-Organization-ID header'
    });
  }
  next();
}

/**
 * Require org admin access
 */
function requireOrgAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!req.organization) {
    return res.status(400).json({ error: 'Organization required' });
  }
  if (req.user.organization_id !== req.organizationId) {
    return res.status(403).json({ error: 'Access denied' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = {
  multiTenantMiddleware,
  requireOrganization,
  requireOrgAdmin,
  getOrganization,
  clearOrgCache
};
