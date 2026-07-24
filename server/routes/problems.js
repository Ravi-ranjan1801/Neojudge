const express = require('express');
const router  = express.Router();
const {
  getProblems, getProblem, createProblem, updateProblem,
  getTags, getProblemSubmissions
} = require('../controllers/problemController');
const { protect, restrictTo } = require('../middleware/auth');
const jwt  = require('jsonwebtoken');
const User = require('../models/User');

const optionalAuth = async (req, _res, next) => {
  try {
    if (req.headers.authorization?.startsWith('Bearer ')) {
      const token   = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    }
  } catch {}
  next();
};

router.get('/',     optionalAuth, getProblems);
router.get('/tags', getTags);
router.get('/:slug', optionalAuth, getProblem);
router.get('/:id/submissions', protect, getProblemSubmissions);
router.post('/',   protect, restrictTo('admin'), createProblem);
router.patch('/:id', protect, restrictTo('admin'), updateProblem);
module.exports = router;
