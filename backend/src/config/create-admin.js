const bcrypt = require('bcryptjs');
const { pool } = require('./db');
require('dotenv').config();

async function createAdmin() {
  console.log('Starting Admin account provisioning...');

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const firstName = process.env.ADMIN_FIRST_NAME || 'System';
  const lastName = process.env.ADMIN_LAST_NAME || 'Admin';
  const organization = process.env.ADMIN_ORGANIZATION || 'System Administration';

  if (!email || !password) {
    console.error('CRITICAL: ADMIN_EMAIL and ADMIN_PASSWORD must be defined in your environment (.env file).');
    process.exit(1);
  }

  if (password.length < 6) {
    console.error('CRITICAL: ADMIN_PASSWORD must be at least 6 characters long.');
    process.exit(1);
  }

  try {
    // Check if user already exists
    const checkRes = await pool.query('SELECT id, role FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    
    if (checkRes.rows.length > 0) {
      const existingUser = checkRes.rows[0];
      if (existingUser.role === 'ADMIN') {
        console.log(`Admin account with email "${email}" already exists. Skipping.`);
        process.exit(0);
      } else {
        console.error(`CRITICAL: A user with email "${email}" exists but has role "${existingUser.role}". Cannot overwrite.`);
        process.exit(1);
      }
    }

    console.log(`Creating ADMIN account: ${email}...`);
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    
    const insertSql = `
      INSERT INTO users (email, password_hash, role, first_name, last_name, npi_number, organization, is_enabled)
      VALUES ($1, $2, 'ADMIN', $3, $4, null, $5, true)
      RETURNING id, email, role, created_at;
    `;
    
    const result = await pool.query(insertSql, [
      email.toLowerCase().trim(),
      passwordHash,
      firstName.trim(),
      lastName.trim(),
      organization.trim()
    ]);
    
    console.log('==================================================');
    console.log('ADMIN account provisioned successfully!');
    console.log(`ID:         ${result.rows[0].id}`);
    console.log(`Email:      ${result.rows[0].email}`);
    console.log(`Role:       ${result.rows[0].role}`);
    console.log(`Created At: ${result.rows[0].created_at}`);
    console.log('==================================================');
  } catch (error) {
    console.error('Error provisioning Admin account:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

createAdmin();
