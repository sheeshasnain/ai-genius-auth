const express = require('express');
const {
  getFreeModelResponse,
  postPremiumModelRequest,
  deleteAICache,
  getServiceStatus,
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');
const { restrictTo } = require('../middleware/rbacMiddleware');

const router = express.Router();

// All AI routes require authentication
// GET /api/ai/status - All authenticated users
router.get('/status', protect, getServiceStatus);

// GET /api/ai/free-model - All authenticated users
router.get('/free-model', protect, getFreeModelResponse);

// POST /api/ai/premium-model - Premium_User and Admin only
router.post('/premium-model', protect, restrictTo('Premium_User', 'Admin'), postPremiumModelRequest);

// DELETE /api/ai/purge-cache - Admin only
router.delete('/purge-cache', protect, restrictTo('Admin'), deleteAICache);

module.exports = router;