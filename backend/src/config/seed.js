const bcrypt = require('bcryptjs');
const { pool } = require('./db');

async function seedDatabase() {
  console.log('Seeding database with default accounts...');

  const users = [
    {
      email: 'provider@hospital.com',
      password: 'ProviderPass123!',
      role: 'PROVIDER',
      first_name: 'John',
      last_name: 'Smith',
      npi_number: '1234567890',
      organization: 'Saint Mary Hospital'
    },
    {
      email: 'reviewer@insurance.com',
      password: 'ReviewerPass123!',
      role: 'REVIEWER',
      first_name: 'Sarah',
      last_name: 'Jones',
      npi_number: null,
      organization: 'BlueShield Insurance'
    }
  ];

  try {
    for (const user of users) {
      // Check if user already exists
      const checkRes = await pool.query('SELECT id FROM users WHERE email = $1', [user.email]);
      
      if (checkRes.rows.length === 0) {
        console.log(`Creating user: ${user.email} (${user.role})...`);
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(user.password, salt);
        
        await pool.query(
          `INSERT INTO users (email, password_hash, role, first_name, last_name, npi_number, organization)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            user.email,
            passwordHash,
            user.role,
            user.first_name,
            user.last_name,
            user.npi_number,
            user.organization
          ]
        );
        console.log(`User ${user.email} created successfully.`);
      } else {
        console.log(`User ${user.email} already exists. Skipping.`);
      }
    }
    console.log('Database seeding completed successfully.');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  } finally {
    await pool.end();
    console.log('Database pool connection closed.');
  }
}

seedDatabase();
