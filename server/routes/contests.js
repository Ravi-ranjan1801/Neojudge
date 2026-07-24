const express = require('express');
const router  = express.Router();
const {
  getContests, getContest, registerForContest, startVirtual,
  submitToContest, getMySubmissions, createContest, endContest,
} = require('../controllers/contestController');
const { protect, restrictTo } = require('../middleware/auth');

const optionalAuth = async (req, _res, next) => {
  try {
    const jwt  = require('jsonwebtoken');
    const User = require('../models/User');
    if (req.headers.authorization?.startsWith('Bearer ')) {
      const token   = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    }
  } catch {}
  next();
};

router.get('/',                    optionalAuth,  getContests);
router.get('/:id',                 optionalAuth,  getContest);
router.post('/',                   protect, restrictTo('admin'), createContest);
router.post('/:id/register',       protect, registerForContest);
router.post('/:id/virtual',        protect, startVirtual);
router.post('/:id/submit',         protect, submitToContest);
router.get('/:id/my-submissions',  protect, getMySubmissions);
router.post('/:id/end',            protect, restrictTo('admin'), endContest);

module.exports = router;
