const express = require('express');
const statsController = require('../controllers/statsController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Enforce auth globally for dashboard endpoints
router.use(requireAuth);

// Fetch metrics
router.get('/stats', statsController.getDashboardStats);

module.exports = router;
