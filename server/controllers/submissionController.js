const axios = require('axios');
const Submission = require('../models/Submission');
const Problem    = require('../models/Problem');
const User       = require('../models/User');

// ─── Judge0 language IDs ──────────────────────────────────────────────────────
const JUDGE0_LANG = {
  cpp:        54, // C++ (GCC 9.2.0)
  python:     71, // Python 3.8.1
  java:       62, // Java (OpenJDK 13.0.1)
  javascript: 63, // JavaScript (Node.js 12.14.0)
  c:          50, // C (GCC 9.2.0)
};

const JUDGE0_URL  = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_KEY  = process.env.JUDGE0_API_KEY || '';

// ─── Submit a single test case to Judge0 ─────────────────────────────────────
const runOnJudge0 = async (code, langId, stdin, timeLimit = 1, memoryLimit = 262144) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(JUDGE0_KEY
      ? { 'X-RapidAPI-Key': JUDGE0_KEY, 'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com' }
      : {}),
  };

  // Create submission
  const { data: { token } } = await axios.post(
    `${JUDGE0_URL}/submissions?base64_encoded=false&wait=false`,
    {
      source_code: code,
      language_id: langId,
      stdin: stdin || '',
      cpu_time_limit: timeLimit,
      memory_limit: memoryLimit,
    },
    { headers }
  );

  // Poll for result (max 15s)
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 500));
    const { data } = await axios.get(
      `${JUDGE0_URL}/submissions/${token}?base64_encoded=false`,
      { headers }
    );
    if (data.status?.id > 2) return data; // finished
  }
  return { status: { id: 5, description: 'Time Limit Exceeded' } }; // TLE fallback
};

// ─── Map Judge0 status to our verdict ────────────────────────────────────────
const mapVerdict = (status) => {
  const id = status?.id;
  if (id === 3)  return 'Accepted';
  if (id === 4)  return 'Wrong Answer';
  if (id === 5)  return 'Time Limit Exceeded';
  if (id === 6)  return 'Compilation Error';
  if (id === 7 || id === 8 || id === 9 || id === 10 || id === 11 || id === 12) return 'Runtime Error';
  if (id === 13) return 'Internal Error';
  if (id === 14) return 'Execution Format Error';
  if (id === 15) return 'Memory Limit Exceeded';
  return 'Wrong Answer';
};

// ─── Mock execution (when Judge0 not configured) ──────────────────────────────
const mockExecute = (code, input) => ({
  status: { id: 3, description: 'Accepted' },
  time: '0.05',
  memory: 1024,
  stdout: '(mock output — configure JUDGE0_API_KEY for real execution)',
  stderr: null,
});

// ─── POST /api/submissions/run ────────────────────────────────────────────────
exports.runCode = async (req, res) => {
  const { code, language, customInput } = req.body;

  if (!code) return res.status(400).json({ success: false, message: 'No code provided' });

  try {
    let result;
    if (!JUDGE0_KEY) {
      result = mockExecute(code, customInput);
    } else {
      result = await runOnJudge0(code, JUDGE0_LANG[language] || 54, customInput);
    }

    res.json({
      success: true,
      output: result.stdout || '',
      stderr: result.stderr || result.compile_output || '',
      executionTime: parseFloat(result.time || 0) * 1000,
      memoryUsed: result.memory || 0,
      status: result.status?.description,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Code execution failed: ' + err.message });
  }
};

// ─── POST /api/submissions ────────────────────────────────────────────────────
exports.submitCode = async (req, res) => {
  const { code, language, problemId } = req.body;

  if (!code || !language || !problemId) {
    return res.status(400).json({ success: false, message: 'Missing required fields' });
  }

  const problem = await Problem.findById(problemId);
  if (!problem) return res.status(404).json({ success: false, message: 'Problem not found' });

  // Create pending submission
  const submission = await Submission.create({
    user: req.user.id,
    problem: problemId,
    code,
    language,
    verdict: 'Pending',
    totalTestCases: problem.testCases.length,
  });

  // Update user stats
  await User.findByIdAndUpdate(req.user.id, {
    $inc: { 'stats.totalSubmissions': 1 },
    $addToSet: { attemptedProblems: problemId },
  });

  // Mark problem as attempted
  await Problem.findByIdAndUpdate(problemId, { $inc: { totalSubmissions: 1 } });

  try {
    if (!JUDGE0_KEY) {
      // Mock mode — simulate acceptance
      const mockVerdict = 'Accepted';
      await submission.updateOne({
        verdict: mockVerdict,
        testCasesPassed: problem.testCases.length,
        executionTime: 45,
        memoryUsed: 1024,
      });
      submission.verdict = mockVerdict;
      submission.testCasesPassed = problem.testCases.length;

      // Update user stats for mock AC
      await User.findByIdAndUpdate(req.user.id, {
        $inc: {
          'stats.acceptedSubmissions': 1,
          [`stats.${problem.difficulty}`]: 1,
        },
        $addToSet: { solvedProblems: { problem: problemId, language } },
      });
      await Problem.findByIdAndUpdate(problemId, { $inc: { acceptedSubmissions: 1 } });
    } else {
      // Real Judge0 execution
      let passed = 0;
      let finalVerdict = 'Accepted';
      let lastResult = null;
      const langId = JUDGE0_LANG[language] || 54;

      for (const tc of problem.testCases) {
        const result = await runOnJudge0(
          code, langId, tc.input,
          problem.timeLimit / 1000,
          problem.memoryLimit * 1024
        );
        const verdict = mapVerdict(result.status);

        if (verdict === 'Accepted') {
          // Compare output
          const actualOut = (result.stdout || '').trim();
          const expectedOut = tc.output.trim();
          if (actualOut === expectedOut) {
            passed++;
          } else {
            finalVerdict = 'Wrong Answer';
            lastResult = result;
            break;
          }
        } else {
          finalVerdict = verdict;
          lastResult = result;
          break;
        }

        lastResult = result;
      }

      await submission.updateOne({
        verdict: finalVerdict,
        testCasesPassed: passed,
        executionTime: parseFloat(lastResult?.time || 0) * 1000,
        memoryUsed: lastResult?.memory || 0,
        compilerOutput: lastResult?.compile_output || '',
        stderr: lastResult?.stderr || '',
      });

      submission.verdict = finalVerdict;
      submission.testCasesPassed = passed;

      if (finalVerdict === 'Accepted') {
        await User.findByIdAndUpdate(req.user.id, {
          $inc: {
            'stats.acceptedSubmissions': 1,
            [`stats.${problem.difficulty}`]: 1,
          },
          $addToSet: { solvedProblems: { problem: problemId, language } },
        });
        await Problem.findByIdAndUpdate(problemId, { $inc: { acceptedSubmissions: 1 } });
      }
    }
  } catch (execErr) {
    await submission.updateOne({ verdict: 'Runtime Error' });
    submission.verdict = 'Runtime Error';
  }

  return res.status(201).json({ success: true, submission });
};

// ─── GET /api/submissions/me ──────────────────────────────────────────────────
exports.getUserSubmissions = async (req, res) => {
  try {
    const submissions = await Submission.find({ user: req.user.id })
      .populate('problem', 'title slug difficulty')
      .sort({ submittedAt: -1 })
      .limit(50)
      .select('-code -aiAnalysis');

    res.json({ success: true, submissions });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch submissions' });
  }
};

// ─── GET /api/submissions/:id ─────────────────────────────────────────────────
exports.getSubmission = async (req, res) => {
  try {
    const sub = await Submission.findById(req.params.id)
      .populate('problem', 'title slug difficulty')
      .populate('user', 'username');

    if (!sub) return res.status(404).json({ success: false, message: 'Submission not found' });
    if (sub.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    res.json({ success: true, submission: sub });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch submission' });
  }
};
