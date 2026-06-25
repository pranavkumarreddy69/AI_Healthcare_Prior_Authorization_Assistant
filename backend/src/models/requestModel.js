const { query, pool } = require('../config/db');
const { REQUEST_STATUS } = require('../config/constants');

/**
 * Insert a new prior authorization request in PENDING state
 */
async function create({
  providerId,
  patientName,
  patientDob,
  patientPolicyNumber,
  diagnosisCode,
  treatmentCode,
  clinicalNotes,
  supabaseFileUrl
}) {
  const sql = `
    INSERT INTO prior_auth_requests (
      provider_id, patient_name, patient_dob, patient_policy_number, 
      diagnosis_code, treatment_code, clinical_notes, supabase_file_url, status
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `;
  const values = [
    providerId,
    patientName.trim(),
    patientDob,
    patientPolicyNumber.trim(),
    diagnosisCode.trim().toUpperCase(),
    treatmentCode.trim().toUpperCase(),
    clinicalNotes ? clinicalNotes.trim() : null,
    supabaseFileUrl.trim(),
    REQUEST_STATUS.PENDING
  ];
  const result = await query(sql, values);
  return result.rows[0];
}

/**
 * Update request with extracted raw text, structured AI summary, and set status to UNDER_REVIEW
 */
async function saveAIResult(id, rawText, aiSummary, status) {
  const sql = `
    UPDATE prior_auth_requests
    SET raw_text = $1, ai_summary = $2, status = $3, updated_at = CURRENT_TIMESTAMP
    WHERE id = $4
    RETURNING *
  `;
  const values = [rawText, JSON.stringify(aiSummary), status, id];
  const result = await query(sql, values);
  return result.rows[0];
}

/**
 * Retrieve all requests with filters and provider details
 */
async function findAll({ userId, role, status, search }) {
  let sql = `
    SELECT r.id, r.patient_name, r.patient_dob, r.patient_policy_number, 
           r.diagnosis_code, r.treatment_code, r.status, r.created_at, r.updated_at,
           r.assigned_reviewer_id,
           COALESCE(rev.first_name || ' ' || rev.last_name, 'Unassigned') AS reviewer_name,
           u.first_name || ' ' || u.last_name AS provider_name, u.organization AS provider_organization
    FROM prior_auth_requests r
    JOIN users u ON r.provider_id = u.id
    LEFT JOIN users rev ON r.assigned_reviewer_id = rev.id
    WHERE 1=1
  `;
  const values = [];
  let paramCount = 0;

  // Enforce role boundaries (Providers only see their own requests)
  if (role === 'PROVIDER') {
    paramCount++;
    sql += ` AND r.provider_id = $${paramCount}`;
    values.push(userId);
  }

  // Filter by status
  if (status) {
    paramCount++;
    sql += ` AND r.status = $${paramCount}`;
    values.push(status);
  }

  // Search by patient name
  if (search) {
    paramCount++;
    sql += ` AND r.patient_name ILIKE $${paramCount}`;
    values.push(`%${search}%`);
  }

  sql += ' ORDER BY r.created_at DESC';

  const result = await query(sql, values);
  return result.rows;
}

/**
 * Retrieve detailed request information (including AI summary and timeline logs)
 */
async function findById(id) {
  const sql = `
    SELECT r.*, u.first_name || ' ' || u.last_name AS provider_name, u.organization AS provider_organization
    FROM prior_auth_requests r
    JOIN users u ON r.provider_id = u.id
    WHERE r.id = $1
  `;
  const result = await query(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Log a request status change in status_logs
 */
async function logStatusChange(requestId, status, updatedById, comments = null) {
  const sql = `
    INSERT INTO status_logs (request_id, status, updated_by, comments)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;
  const result = await query(sql, [requestId, status, updatedById, comments]);
  return result.rows[0];
}

/**
 * Fetch status change logs for a request
 */
async function getStatusTimeline(requestId) {
  const sql = `
    SELECT l.status, l.comments, l.changed_at,
           COALESCE(u.first_name || ' ' || u.last_name, 'AI System') AS updated_by_name,
           COALESCE(u.role::text, 'SYSTEM') AS updated_by_role
    FROM status_logs l
    LEFT JOIN users u ON l.updated_by = u.id
    WHERE l.request_id = $1
    ORDER BY l.changed_at ASC
  `;
  const result = await query(sql, [requestId]);
  return result.rows;
}

/**
 * Programmatically submit a reviewer decision using a database transaction
 */
async function submitReview(requestId, reviewerId, decision, comments) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    // 1. Update the request status and set updated_at
    const updateRequestSql = `
      UPDATE prior_auth_requests
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;
    const requestRes = await client.query(updateRequestSql, [decision, requestId]);
    
    if (requestRes.rows.length === 0) {
      throw new Error(`Request with ID ${requestId} not found.`);
    }
    
    // 2. Insert decision into reviews table
    const insertReviewSql = `
      INSERT INTO reviews (request_id, reviewer_id, decision, comments)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    await client.query(insertReviewSql, [requestId, reviewerId, decision, comments]);
    
    // 3. Log state transition in status_logs
    const insertLogSql = `
      INSERT INTO status_logs (request_id, status, updated_by, comments)
      VALUES ($1, $2, $3, $4)
    `;
    await client.query(insertLogSql, [requestId, decision, reviewerId, comments]);
    
    await client.query('COMMIT');
    return requestRes.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Retrieve prior authorization statistics.
 * If PROVIDER, statistics are scoped to their own requests.
 * If REVIEWER, statistics compile all requests platform-wide.
 */
async function getStats({ userId, role }) {
  let sql = `
    SELECT 
      COUNT(*)::int AS total,
      COUNT(CASE WHEN r.status = 'PENDING' THEN 1 END)::int AS pending,
      COUNT(CASE WHEN r.status = 'UNDER_REVIEW' THEN 1 END)::int AS "underReview",
      COUNT(CASE WHEN r.status = 'APPROVED' THEN 1 END)::int AS approved,
      COUNT(CASE WHEN r.status = 'REJECTED' THEN 1 END)::int AS rejected
    FROM prior_auth_requests r
  `;
  const values = [];

  if (role === 'PROVIDER') {
    sql += ` WHERE r.provider_id = $1`;
    values.push(userId);
  }

  const result = await query(sql, values);
  return result.rows[0];
}

/**
 * Assign a reviewer to a request
 */
async function assignReviewer(requestId, reviewerId) {
  const sql = `
    UPDATE prior_auth_requests
    SET assigned_reviewer_id = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = $2
    RETURNING *
  `;
  const result = await query(sql, [reviewerId, requestId]);
  return result.rows[0];
}

/**
 * Bulk assign a reviewer to multiple requests
 */
async function bulkAssignReviewers(requestIds, reviewerId) {
  const sql = `
    UPDATE prior_auth_requests
    SET assigned_reviewer_id = $1, updated_at = CURRENT_TIMESTAMP
    WHERE id = ANY($2)
    RETURNING *
  `;
  const result = await query(sql, [reviewerId, requestIds]);
  return result.rows;
}

module.exports = {
  create,
  saveAIResult,
  findAll,
  findById,
  logStatusChange,
  getStatusTimeline,
  submitReview,
  getStats,
  assignReviewer,
  bulkAssignReviewers
};


