/**
 * MySQL Database Configuration
 * Connects to the existing Drupal database
 */

const mysql = require('mysql2/promise');

let pool = null;

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nsia_drupal',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
};

/**
 * Initialize database connection pool
 */
async function initDatabase() {
  try {
    pool = mysql.createPool(dbConfig);

    // Test the connection
    const connection = await pool.getConnection();
    console.log('Connected to MySQL database:', dbConfig.database);
    connection.release();

    return pool;
  } catch (error) {
    console.error('Database connection failed:', error.message);
    throw error;
  }
}

/**
 * Get the database pool
 */
function getPool() {
  if (!pool) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return pool;
}

/**
 * Execute a query
 * @param {string} sql - SQL query
 * @param {Array} params - Query parameters
 */
async function query(sql, params = []) {
  const connection = await getPool().getConnection();
  try {
    const [results] = await connection.execute(sql, params);
    return results;
  } finally {
    connection.release();
  }
}

/**
 * Execute a query that returns a single row
 */
async function queryOne(sql, params = []) {
  const results = await query(sql, params);
  return results[0] || null;
}

/**
 * Execute an insert and return the insert ID
 */
async function insert(sql, params = []) {
  const connection = await getPool().getConnection();
  try {
    const [result] = await connection.execute(sql, params);
    return result.insertId;
  } finally {
    connection.release();
  }
}

/**
 * Execute an update and return affected rows
 */
async function update(sql, params = []) {
  const connection = await getPool().getConnection();
  try {
    const [result] = await connection.execute(sql, params);
    return result.affectedRows;
  } finally {
    connection.release();
  }
}

/**
 * Begin a transaction
 */
async function beginTransaction() {
  const connection = await getPool().getConnection();
  await connection.beginTransaction();
  return connection;
}

/**
 * Close database pool
 */
async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
    console.log('Database connection pool closed');
  }
}

module.exports = {
  initDatabase,
  getPool,
  query,
  queryOne,
  insert,
  update,
  beginTransaction,
  closeDatabase,
};
