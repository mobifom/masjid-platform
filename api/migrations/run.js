/**
 * Database Migration Runner
 * Run with: npm run migrate
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nsia_drupal',
  multipleStatements: true,
};

async function runMigrations() {
  let connection;

  try {
    console.log('Connecting to database...');
    connection = await mysql.createConnection(DB_CONFIG);
    console.log('Connected successfully.\n');

    // Get list of migration files
    const migrationsDir = __dirname;
    const files = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      console.log('No migration files found.');
      return;
    }

    console.log(`Found ${files.length} migration file(s).\n`);

    // Check which migrations have been run
    try {
      const [rows] = await connection.query(
        'SELECT migration FROM nsia_migrations'
      );
      const executed = new Set(rows.map(r => r.migration));

      for (const file of files) {
        const migrationName = file.replace('.sql', '');

        if (executed.has(migrationName)) {
          console.log(`⏭️  Skipping ${file} (already executed)`);
          continue;
        }

        console.log(`🔄 Running ${file}...`);

        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await connection.query(sql);

        console.log(`✅ Completed ${file}\n`);
      }
    } catch (error) {
      if (error.code === 'ER_NO_SUCH_TABLE') {
        // First run - execute all migrations
        console.log('First migration run detected.\n');

        for (const file of files) {
          console.log(`🔄 Running ${file}...`);

          const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
          await connection.query(sql);

          console.log(`✅ Completed ${file}\n`);
        }
      } else {
        throw error;
      }
    }

    console.log('✨ All migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

runMigrations();
