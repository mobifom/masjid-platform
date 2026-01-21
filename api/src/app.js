/**
 * Masjid Platform - Multi-Tenant API
 * Single API serving multiple organizations
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const routes = require('./routes');
const organizationsRoutes = require('./routes/organizations.routes');
const errorHandler = require('./middleware/errorHandler');
const { multiTenantMiddleware } = require('./middleware/multiTenant');
const { initDatabase } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());

// CORS configuration - secure by default
const corsOrigins = process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map(o => o.trim()) : [];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) {
      return callback(null, true);
    }
    // Check if origin is in allowed list
    if (corsOrigins.length === 0 || corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    // In development, allow localhost origins
    if (process.env.NODE_ENV !== 'production' && origin.includes('localhost')) {
      return callback(null, true);
    }
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Body parsing
app.use((req, res, next) => {
  if (req.path === '/api/payments/webhook') {
    next();
  } else {
    express.json()(req, res, next);
  }
});
app.use(express.urlencoded({ extended: true }));

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    platform: 'Masjid Platform',
    version: '1.0.0',
    multiTenant: true,
    timestamp: new Date().toISOString()
  });
});

// Organizations routes (public - no org context needed)
app.use('/api/organizations', organizationsRoutes);

// Multi-tenant middleware (extracts org context for remaining routes)
app.use('/api', multiTenantMiddleware);

// API Routes (require org context)
app.use('/api', routes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    await initDatabase();
    console.log('Database connection established');

    app.listen(PORT, '0.0.0.0', () => {
      console.log('═══════════════════════════════════════════════════════');
      console.log('  Masjid Platform - Multi-Tenant API');
      console.log('═══════════════════════════════════════════════════════');
      console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`  Port: ${PORT}`);
      console.log(`  API URL: ${process.env.API_BASE_URL || `http://localhost:${PORT}`}`);
      console.log('═══════════════════════════════════════════════════════');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
