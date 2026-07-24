const express    = require('express');
const router     = express.Router();
const rateLimit  = require('express-rate-limit');
const { generateProblem, publishProblem, validateProblem } = require('../controllers/generateController');
const { protect, restrictTo } = require('../middleware/auth');

const genLimiter = rateLimit({
  windowMs: 60 * 1000, max: 5,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { success: false, message: 'Slow down — max 5 generations per minute.' },
});

router.post('/problem',  protect, genLimiter, generateProblem);
router.post('/publish',  protect, restrictTo('admin'), publishProblem);
router.post('/validate', protect, validateProblem);
module.exports = router;
