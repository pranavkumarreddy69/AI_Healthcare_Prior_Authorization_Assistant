const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const auditService = require('../services/auditService');
const requestModel = require('../models/requestModel');

/**
 * Fetch Admin Dashboard statistics
 */
async function getAdminStats(req, res) {
  try {
    // 1. Gather User statistics
    const userStatsRes = await query(`
      SELECT 
        COUNT(*)::int AS total_users,
        COUNT(CASE WHEN role = 'PROVIDER' THEN 1 END)::int AS total_providers,
        COUNT(CASE WHEN role = 'REVIEWER' THEN 1 END)::int AS total_reviewers,
        COUNT(CASE WHEN is_enabled = true THEN 1 END)::int AS active_users,
        COUNT(CASE WHEN is_enabled = false THEN 1 END)::int AS disabled_users
      FROM users
    `);

    // 2. Gather Request statistics
    const requestStatsRes = await query(`
      SELECT 
        COUNT(*)::int AS total_requests,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END)::int AS pending_requests,
        COUNT(CASE WHEN status = 'UNDER_REVIEW' THEN 1 END)::int AS under_review_requests,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END)::int AS approved_requests,
        COUNT(CASE WHEN status = 'REJECTED' THEN 1 END)::int AS rejected_requests
      FROM prior_auth_requests
    `);

    // 3. Compute Average Review Time (seconds)
    const reviewTimeRes = await query(`
      SELECT COALESCE(AVG(EXTRACT(EPOCH FROM (r.created_at - p.created_at))), 0)::float AS avg_seconds 
      FROM reviews r 
      JOIN prior_auth_requests p ON r.request_id = p.id
    `);

    // 4. Fetch Recent Audit Activities
    const recentActivityRes = await query(`
      SELECT a.*, COALESCE(u.first_name || ' ' || u.last_name, 'System') AS actor_name 
      FROM audit_logs a 
      LEFT JOIN users u ON a.actor_id = u.id 
      ORDER BY a.created_at DESC 
      LIMIT 10
    `);

    res.status(200).json({
      users: userStatsRes.rows[0],
      requests: requestStatsRes.rows[0],
      avgReviewTimeSeconds: reviewTimeRes.rows[0].avg_seconds,
      recentActivity: recentActivityRes.rows
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Internal server error fetching admin statistics.' });
  }
}

/**
 * Fetch all users
 */
async function getAllUsers(req, res) {
  try {
    const result = await query(`
      SELECT id, email, role, first_name AS "firstName", last_name AS "lastName", 
             npi_number AS "npiNumber", organization, is_enabled AS "isEnabled", created_at AS "createdAt"
      FROM users
      ORDER BY created_at DESC
    `);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching all users:', error);
    res.status(500).json({ error: 'Internal server error fetching users.' });
  }
}

/**
 * Create a new user
 */
async function createUser(req, res) {
  const { email, password, role, firstName, lastName, npiNumber, organization } = req.body;

  if (!email || !password || !role || !firstName || !lastName) {
    return res.status(400).json({ error: 'Missing required user creation fields.' });
  }

  if (!['PROVIDER', 'REVIEWER', 'ADMIN'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role specified.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  if (role === 'PROVIDER' && (!npiNumber || !/^\d{10}$/.test(npiNumber))) {
    return res.status(400).json({ error: 'A valid 10-digit National Provider Identifier (NPI) is required for Providers.' });
  }

  try {
    // Check if email already exists
    const checkRes = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (checkRes.rows.length > 0) {
      return res.status(409).json({ error: 'A user with this email address already exists.' });
    }

    // Check if NPI already exists
    if (role === 'PROVIDER' && npiNumber) {
      const checkNpi = await query('SELECT id FROM users WHERE npi_number = $1', [npiNumber.trim()]);
      if (checkNpi.rows.length > 0) {
        return res.status(409).json({ error: 'A provider with this NPI number already exists.' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const insertSql = `
      INSERT INTO users (email, password_hash, role, first_name, last_name, npi_number, organization, is_enabled)
      VALUES ($1, $2, $3, $4, $5, $6, $7, true)
      RETURNING id, email, role, first_name AS "firstName", last_name AS "lastName", organization, created_at AS "createdAt";
    `;

    const values = [
      email.toLowerCase().trim(),
      passwordHash,
      role,
      firstName.trim(),
      lastName.trim(),
      npiNumber ? npiNumber.trim() : null,
      organization ? organization.trim() : null
    ];

    const result = await query(insertSql, values);
    const newUser = result.rows[0];

    // Audit log user creation
    await auditService.logEvent({
      actorId: req.user.id,
      action: 'USER_CREATION',
      targetType: 'users',
      targetId: newUser.id,
      details: { email: newUser.email, role: newUser.role }
    });

    res.status(201).json({
      message: 'User account created successfully.',
      user: newUser
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error during user creation.' });
  }
}

/**
 * Edit user details
 */
async function editUser(req, res) {
  const { id } = req.params;
  const { firstName, lastName, organization, npiNumber } = req.body;

  if (!firstName || !lastName) {
    return res.status(400).json({ error: 'First name and Last name are required.' });
  }

  try {
    // Check if user exists
    const checkRes = await query('SELECT role, npi_number FROM users WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const userRole = checkRes.rows[0].role;
    if (userRole === 'PROVIDER' && (!npiNumber || !/^\d{10}$/.test(npiNumber))) {
      return res.status(400).json({ error: 'A valid 10-digit National Provider Identifier (NPI) is required for Providers.' });
    }

    // Check if NPI already exists for another provider
    if (userRole === 'PROVIDER' && npiNumber && npiNumber !== checkRes.rows[0].npi_number) {
      const checkNpi = await query('SELECT id FROM users WHERE npi_number = $1 AND id <> $2', [npiNumber.trim(), id]);
      if (checkNpi.rows.length > 0) {
        return res.status(409).json({ error: 'A provider with this NPI number already exists.' });
      }
    }

    const updateSql = `
      UPDATE users
      SET first_name = $1, last_name = $2, organization = $3, npi_number = $4, updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING id, email, role, first_name AS "firstName", last_name AS "lastName", organization, is_enabled AS "isEnabled";
    `;

    const result = await query(updateSql, [
      firstName.trim(),
      lastName.trim(),
      organization ? organization.trim() : null,
      npiNumber ? npiNumber.trim() : null,
      id
    ]);

    const updatedUser = result.rows[0];

    // Audit log user update
    await auditService.logEvent({
      actorId: req.user.id,
      action: 'USER_UPDATE',
      targetType: 'users',
      targetId: updatedUser.id,
      details: { firstName, lastName, organization, npiNumber }
    });

    res.status(200).json({
      message: 'User account updated successfully.',
      user: updatedUser
    });
  } catch (error) {
    console.error('Error editing user:', error);
    res.status(500).json({ error: 'Internal server error updating user details.' });
  }
}

/**
 * Toggle enable/disable user
 */
async function toggleUserEnabled(req, res) {
  const { id } = req.params;

  try {
    // Check if user exists
    const checkRes = await query('SELECT id, is_enabled, role, email FROM users WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const targetUser = checkRes.rows[0];

    // Prevent administrators from disabling themselves
    if (targetUser.id === req.user.id) {
      return res.status(400).json({ error: 'You cannot enable or disable your own account.' });
    }

    const targetState = !targetUser.is_enabled;
    await query('UPDATE users SET is_enabled = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [targetState, id]);

    const action = targetState ? 'USER_ENABLE' : 'USER_DISABLE';

    // Audit log state change
    await auditService.logEvent({
      actorId: req.user.id,
      action,
      targetType: 'users',
      targetId: id,
      details: { email: targetUser.email, role: targetUser.role }
    });

    res.status(200).json({
      message: `User account has been successfully ${targetState ? 'enabled' : 'disabled'}.`,
      isEnabled: targetState
    });
  } catch (error) {
    console.error('Error toggling user enabled state:', error);
    res.status(500).json({ error: 'Internal server error toggling user status.' });
  }
}

/**
 * Reset user password
 */
async function resetUserPassword(req, res) {
  const { id } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password is required and must be at least 6 characters long.' });
  }

  try {
    // Check if user exists
    const checkRes = await query('SELECT id, email, role FROM users WHERE id = $1', [id]);
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const targetUser = checkRes.rows[0];

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await query('UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [passwordHash, id]);

    // Audit log password reset
    await auditService.logEvent({
      actorId: req.user.id,
      action: 'PASSWORD_RESET',
      targetType: 'users',
      targetId: id,
      details: { email: targetUser.email, role: targetUser.role, triggeredBy: 'ADMIN' }
    });

    res.status(200).json({
      message: 'User password reset successfully.'
    });
  } catch (error) {
    console.error('Error resetting user password:', error);
    res.status(500).json({ error: 'Internal server error resetting user password.' });
  }
}

/**
 * Retrieve all requests and all active reviewers
 */
async function getAdminRequests(req, res) {
  try {
    const requests = await requestModel.findAll({});
    const reviewersRes = await query(
      "SELECT id, email, first_name AS \"firstName\", last_name AS \"lastName\", organization FROM users WHERE role = 'REVIEWER' AND is_enabled = true ORDER BY first_name ASC"
    );
    res.status(200).json({
      requests,
      reviewers: reviewersRes.rows
    });
  } catch (error) {
    console.error('Error fetching admin requests:', error);
    res.status(500).json({ error: 'Internal server error fetching requests and reviewers.' });
  }
}

/**
 * Assign a reviewer to a request
 */
async function assignRequestReviewer(req, res) {
  const { id } = req.params;
  const { reviewerId } = req.body; // Can be integer or null

  try {
    // 1. Fetch current request to check old assignee
    const request = await requestModel.findById(id);
    if (!request) {
      return res.status(404).json({ error: 'Prior authorization request not found.' });
    }

    // 2. Validate reviewer if reviewerId is provided
    if (reviewerId !== null && reviewerId !== undefined) {
      const reviewerCheck = await query(
        "SELECT id, first_name || ' ' || last_name AS name FROM users WHERE id = $1 AND role = 'REVIEWER' AND is_enabled = true",
        [reviewerId]
      );
      if (reviewerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid or disabled reviewer specified.' });
      }
    }

    // 3. Assign reviewer
    const targetReviewerId = reviewerId || null;
    const updatedRequest = await requestModel.assignReviewer(parseInt(id, 10), targetReviewerId);

    // 4. Log status log/history if assignment changes
    const oldReviewerId = request.assigned_reviewer_id;
    if (oldReviewerId !== targetReviewerId) {
      // Create status log entry for audit timeline
      let comment = '';
      if (targetReviewerId === null) {
        comment = 'Reviewer assignment removed.';
      } else {
        const reviewerDetails = await query("SELECT first_name || ' ' || last_name AS name FROM users WHERE id = $1", [targetReviewerId]);
        comment = `Assigned to reviewer: ${reviewerDetails.rows[0]?.name || 'Unknown'}`;
      }
      await requestModel.logStatusChange(id, request.status, req.user.id, comment);

      // Record in audit_logs
      await auditService.logEvent({
        actorId: req.user.id,
        action: 'REVIEWER_ASSIGNMENT',
        targetType: 'prior_auth_requests',
        targetId: id,
        details: { oldReviewerId, newReviewerId: targetReviewerId }
      });
    }

    res.status(200).json({
      message: 'Reviewer assigned successfully.',
      request: updatedRequest
    });
  } catch (error) {
    console.error('Error assigning reviewer:', error);
    res.status(500).json({ error: 'Internal server error assigning reviewer.' });
  }
}

/**
 * Bulk assign a reviewer to multiple requests
 */
async function bulkAssignRequestReviewers(req, res) {
  const { requestIds, reviewerId } = req.body; // requestIds is array, reviewerId is integer or null

  if (!Array.isArray(requestIds) || requestIds.length === 0) {
    return res.status(400).json({ error: 'A non-empty list of request IDs is required.' });
  }

  try {
    // Validate reviewer if provided
    if (reviewerId !== null && reviewerId !== undefined) {
      const reviewerCheck = await query(
        "SELECT id FROM users WHERE id = $1 AND role = 'REVIEWER' AND is_enabled = true",
        [reviewerId]
      );
      if (reviewerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid or disabled reviewer specified.' });
      }
    }

    const targetReviewerId = reviewerId || null;

    // Fetch names for logs
    let reviewerName = 'Unassigned';
    if (targetReviewerId !== null) {
      const reviewerDetails = await query("SELECT first_name || ' ' || last_name AS name FROM users WHERE id = $1", [targetReviewerId]);
      reviewerName = reviewerDetails.rows[0]?.name || 'Unknown';
    }

    // Process each request
    for (const id of requestIds) {
      const request = await requestModel.findById(id);
      if (request) {
        const oldReviewerId = request.assigned_reviewer_id;
        if (oldReviewerId !== targetReviewerId) {
          // Update database
          await requestModel.assignReviewer(id, targetReviewerId);

          // Log in request timeline logs
          const comment = targetReviewerId === null 
            ? 'Reviewer assignment removed.' 
            : `Assigned to reviewer: ${reviewerName}`;
          await requestModel.logStatusChange(id, request.status, req.user.id, comment);

          // Log audit log
          await auditService.logEvent({
            actorId: req.user.id,
            action: 'REVIEWER_ASSIGNMENT',
            targetType: 'prior_auth_requests',
            targetId: id,
            details: { oldReviewerId, newReviewerId: targetReviewerId }
          });
        }
      }
    }

    res.status(200).json({
      message: 'Bulk reviewer assignment completed successfully.'
    });
  } catch (error) {
    console.error('Error during bulk reviewer assignment:', error);
    res.status(500).json({ error: 'Internal server error during bulk reviewer assignment.' });
  }
}

module.exports = {
  getAdminStats,
  getAllUsers,
  createUser,
  editUser,
  toggleUserEnabled,
  resetUserPassword,
  getAdminRequests,
  assignRequestReviewer,
  bulkAssignRequestReviewers
};
