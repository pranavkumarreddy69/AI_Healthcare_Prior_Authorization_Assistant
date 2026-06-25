const { query } = require('../config/db');
const { USER_ROLES } = require('../config/constants');

/**
 * Find user by email
 * @param {string} email 
 * @returns {Promise<object|null>}
 */
async function findByEmail(email) {
  const sql = 'SELECT * FROM users WHERE email = $1';
  const result = await query(sql, [email.toLowerCase().trim()]);
  return result.rows[0] || null;
}

/**
 * Find user by ID
 * @param {number} id 
 * @returns {Promise<object|null>}
 */
async function findById(id) {
  const sql = 'SELECT id, email, role, first_name, last_name, npi_number, organization, is_enabled, created_at FROM users WHERE id = $1';
  const result = await query(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Create a new provider user
 * Note: Only providers are allowed to register publicly
 * @param {object} userData 
 * @returns {Promise<object>}
 */
async function createProvider({ email, passwordHash, firstName, lastName, npiNumber, organization }) {
  const sql = `
    INSERT INTO users (email, password_hash, role, first_name, last_name, npi_number, organization)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING id, email, role, first_name, last_name, npi_number, organization, created_at
  `;
  
  const values = [
    email.toLowerCase().trim(),
    passwordHash,
    USER_ROLES.PROVIDER,
    firstName.trim(),
    lastName.trim(),
    npiNumber ? npiNumber.trim() : null,
    organization ? organization.trim() : null
  ];
  
  const result = await query(sql, values);
  return result.rows[0];
}

module.exports = {
  findByEmail,
  findById,
  createProvider
};
