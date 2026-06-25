const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { USER_ROLES } = require('../config/constants');

const router = express.Router();

// Enforce authentication and require ADMIN role globally for these routes
router.use(requireAuth);
router.use(requireRole(USER_ROLES.ADMIN));

// Dashboard metrics
router.get('/stats', adminController.getAdminStats);

// User management endpoints
router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.editUser);
router.patch('/users/:id/toggle', adminController.toggleUserEnabled);
router.post('/users/:id/reset-password', adminController.resetUserPassword);

// Reviewer assignment endpoints
router.get('/requests', adminController.getAdminRequests);
router.patch('/requests/bulk-assign', adminController.bulkAssignRequestReviewers);
router.patch('/requests/:id/assign', adminController.assignRequestReviewer);

module.exports = router;
