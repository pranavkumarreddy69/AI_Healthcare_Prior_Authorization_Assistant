const express = require('express');
const requestController = require('../controllers/requestController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');
const { USER_ROLES } = require('../config/constants');

const router = express.Router();

// Enforce auth globally for prior auth requests
router.use(requireAuth);

// Create request (Providers only)
router.post('/', requireRole(USER_ROLES.PROVIDER), requestController.createRequest);

// List requests (Providers see their own, Reviewers see all)
router.get('/', requestController.getAllRequests);

// Get request by ID
router.get('/:id', requestController.getRequestById);

// Submit review (Reviewers only)
router.post('/:id/review', requireRole(USER_ROLES.REVIEWER), requestController.submitReview);

module.exports = router;
