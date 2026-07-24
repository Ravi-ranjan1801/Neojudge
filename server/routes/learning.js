const express   = require('express');
const router    = express.Router();
const rateLimit = require('express-rate-limit');
const {
  getLearningPath, getDrillProblems, getRecommendations,
  generateStudyPlan, detectPlagiarism,
} = require('../controllers/learningController');
const { protect } = require('../middleware/auth');

const limiter = rateLimit({
  windowMs: 60*1000, max: 15,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { success:false, message:'Too many AI requests. Please wait.' },
});

router.get('/path',            protect, limiter, getLearningPath);
router.get('/drill',           protect,          getDrillProblems);
router.get('/recommendations', protect, limiter, getRecommendations);
router.post('/study-plan',     protect, limiter, generateStudyPlan);
router.post('/plagiarism',     protect, limiter, detectPlagiarism);

module.exports = router;
