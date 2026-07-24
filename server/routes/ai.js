const express   = require('express');
const router    = express.Router();
const rateLimit = require('express-rate-limit');
const {
  getHint, analyzeCode, getEditorial, predictTLE, convertCode,
} = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

const aiLimiter = rateLimit({
  windowMs: 10*60*1000, max: 40,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { success:false, message:'Too many AI requests. Please wait a moment.' },
});

router.post('/hint',        protect, aiLimiter, getHint);
router.post('/analyze',     protect, aiLimiter, analyzeCode);
router.post('/editorial',   protect, aiLimiter, getEditorial);
router.post('/tle-predict', protect, aiLimiter, predictTLE);
router.post('/convert',     protect, aiLimiter, convertCode);

module.exports = router;
