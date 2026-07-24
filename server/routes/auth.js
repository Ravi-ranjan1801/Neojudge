const express    = require('express');
const router     = express.Router();
const rateLimit  = require('express-rate-limit');
const { register, login, getMe, updateProfile } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const limiter = rateLimit({ windowMs: 15*60*1000, max: 10,
  message: { success: false, message: 'Too many requests. Try again later.' } });

router.post('/register', limiter, register);
router.post('/login',    limiter, login);
router.get('/me',        protect, getMe);
router.patch('/profile', protect, updateProfile);
module.exports = router;
