const express = require('express');
const router  = express.Router();
const { runCode, submitCode, getUserSubmissions, getSubmission } = require('../controllers/submissionController');
const { protect } = require('../middleware/auth');

router.post('/run',  protect, runCode);
router.post('/',     protect, submitCode);
router.get('/me',    protect, getUserSubmissions);
router.get('/:id',   protect, getSubmission);

module.exports = router;
