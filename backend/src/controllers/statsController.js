const requestModel = require('../models/requestModel');

/**
 * Handle fetching dashboard statistics
 */
async function getDashboardStats(req, res) {
  try {
    const stats = await requestModel.getStats({
      userId: req.user.id,
      role: req.user.role
    });
    
    res.status(200).json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error fetching dashboard statistics.' });
  }
}

module.exports = {
  getDashboardStats
};
