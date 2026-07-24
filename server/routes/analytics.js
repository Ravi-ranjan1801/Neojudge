const express = require('express');
const router  = express.Router();
const { getMyAnalytics, getLeaderboard, getPlatformStats } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.get('/me',         protect, getMyAnalytics);
router.get('/leaderboard', getLeaderboard);
router.get('/platform',    getPlatformStats);
module.exports = router;
