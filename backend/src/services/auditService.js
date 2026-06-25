const { query } = require('../config/db');

/**
 * Log system audit events into the database.
 * Designed to swallow logging errors to prevent breaking core functional flows.
 * 
 * @param {object} params
 * @param {number|null} params.actorId - User ID triggering the event (null if system/AI)
 * @param {string} params.action - Event action descriptor ('USER_LOGIN', 'USER_LOGOUT', etc.)
 * @param {string|null} params.targetType - Target entity type (e.g. 'users', 'prior_auth_requests')
 * @param {number|null} params.targetId - Target entity primary key ID
 * @param {object|null} params.details - Extra meta details (stored as JSONB)
 * @returns {Promise<object|null>}
 */
async function logEvent({ actorId, action, targetType = null, targetId = null, details = null }) {
  try {
    const sql = `
      INSERT INTO audit_logs (actor_id, action, target_type, target_id, details)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const values = [
      actorId,
      action,
      targetType,
      targetId,
      details ? JSON.stringify(details) : null
    ];
    
    const result = await query(sql, values);
    return result.rows[0];
  } catch (error) {
    console.error('Audit Logging failure:', error.message);
    return null;
  }
}

module.exports = {
  logEvent
};
