const { pool } = require('./db');

async function runAdminMigration() {
  console.log('Running Admin Portal database migrations...');
  
  const client = await pool.connect();
  try {
    // 1. Add ADMIN to user_role enum
    // In PostgreSQL, ALTER TYPE ADD VALUE cannot run inside a transaction block.
    // So we run it independently on the client without BEGIN/COMMIT.
    console.log('Altering user_role enum to add ADMIN...');
    try {
      await client.query("ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'ADMIN'");
      console.log("Added 'ADMIN' to user_role enum successfully.");
    } catch (enumError) {
      // If the database does not support IF NOT EXISTS for ALTER TYPE (PG < 12),
      // we catch the duplicate error.
      if (enumError.code === '42710' || enumError.message.includes('already exists')) {
        console.log("'ADMIN' value already exists in user_role enum.");
      } else {
        throw enumError;
      }
    }

    // Now start a transaction for the remaining table changes
    await client.query('BEGIN');

    // 2. Add is_enabled column to users table
    console.log('Adding is_enabled column to users table...');
    await client.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN DEFAULT TRUE;
    `);

    // 3. Create audit_logs table
    console.log('Creating audit_logs table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
          id SERIAL PRIMARY KEY,
          actor_id INT REFERENCES users(id) ON DELETE SET NULL,
          action VARCHAR(100) NOT NULL,
          target_type VARCHAR(50),
          target_id INT,
          details JSONB,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. Add assigned_reviewer_id column to prior_auth_requests table
    console.log('Adding assigned_reviewer_id column to prior_auth_requests table...');
    await client.query(`
      ALTER TABLE prior_auth_requests
      ADD COLUMN IF NOT EXISTS assigned_reviewer_id INT REFERENCES users(id) ON DELETE SET NULL;
    `);

    await client.query('COMMIT');
    console.log('Admin Portal database migrations completed successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error executing admin migrations:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runAdminMigration();
