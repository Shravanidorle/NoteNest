const express = require('express');
const {
  getDashboardStats,
  getRecentNotes,
} = require('../controllers/dashboardController');

const router = express.Router();

router.get('/stats', getDashboardStats);
router.get('/recent', getRecentNotes);

module.exports = router;
