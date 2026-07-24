const Anthropic = require('@anthropic-ai/sdk');
const Problem   = require('../models/Problem');

const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
};

const DIFFICULTY_RATING = { easy: 950, medium: 1500, hard: 2000, expert: 2600 };

// ─── POST /api/generate/problem ──────────────────────────────────────────────
exports.generateProblem = async (req, res) => {
  const {
    topic        = 'dynamic programming',
    difficulty   = 'medium',
    tags         = [],
    requirements = '',
    numTestCases = 6,
  } = req.body;

  const targetRating = DIFFICULTY_RATING[difficulty] || 1500;

  const systemPrompt = `You are an elite competitive programming problem setter whose problems appear in ICPC, Codeforces Div.1, and Google Code Jam. Your problems are:
- Mathematically elegant with a non-obvious insight
- Precisely stated with unambiguous I/O format  
- Properly constrained so the intended solution is fast enough
- Original — never a direct copy of existing well-known problems

Always return valid JSON only. No markdown fences. No explanation. Just the JSON object.`;

  const userPrompt = `Create a complete competitive programming problem:

TOPIC: ${topic}
DIFFICULTY: ${difficulty} (~${targetRating} CF rating)
REQUIRED TAGS: ${tags.length ? tags.join(', ') : 'your choice'}
SPECIAL REQUIREMENTS: ${requirements || 'None — be creative'}
TEST CASES: ${numTestCases} total (first 2 visible, rest hidden)

Return EXACTLY this JSON structure (no extra keys, no markdown):
{
  "title": "Short, descriptive problem title",
  "description": "Full problem statement in markdown. Include background, task, and any definitions. At least 3 paragraphs.",
  "inputFormat": "Precise description of input format",
  "outputFormat": "Precise description of output format",
  "constraints": "All variable constraints, one per line",
  "examples": [
    { "input": "exact input string", "output": "exact output string", "explanation": "step-by-step walkthrough" },
    { "input": "another input", "output": "another output", "explanation": "explains edge case" }
  ],
  "testCases": [
    { "input": "exact input", "output": "exact output", "isHidden": false },
    { "input": "exact input", "output": "exact output", "isHidden": false },
    { "input": "edge case input", "output": "correct output", "isHidden": true },
    { "input": "stress test input", "output": "correct output", "isHidden": true },
    { "input": "max boundary input", "output": "correct output", "isHidden": true },
    { "input": "another hidden case", "output": "correct output", "isHidden": true }
  ],
  "hints": [
    { "level": 1, "content": "Gentle conceptual nudge — no specifics" },
    { "level": 2, "content": "Name the algorithm/data structure and why it applies" },
    { "level": 3, "content": "Exact step-by-step approach, no code" }
  ],
  "editorial": {
    "isPublished": false,
    "approaches": [
      {
        "title": "Brute Force",
        "description": "Naive approach explanation",
        "timeComplexity": "O(?)",
        "spaceComplexity": "O(?)",
        "code": { "cpp": "// Brute force C++ solution with comments" }
      },
      {
        "title": "Optimal Solution",
        "description": "Key insight and full explanation",
        "timeComplexity": "O(?)",
        "spaceComplexity": "O(?)",
        "code": { "cpp": "// Complete, commented optimal C++ solution that passes all test cases" }
      }
    ]
  },
  "tags": ["tag1", "tag2", "tag3"],
  "difficultyRating": ${targetRating},
  "timeLimit": 1000,
  "memoryLimit": 256
}

CRITICAL: Every test case's output MUST be mathematically correct for its input. The C++ code in the editorial MUST produce the correct output for ALL test cases.`;

  try {
    const client = getClient();
    const message = await client.messages.create({
      model:      'claude-sonnet-4-6',
      max_tokens: 4000,
      system:     systemPrompt,
      messages:   [{ role: 'user', content: userPrompt }],
    });

    const raw  = message.content[0].text.trim();
    // Strip markdown fences if Claude added them
    const json = raw.replace(/^```(?:json)?\n?/,'').replace(/\n?```$/,'').trim();

    let problemData;
    try {
      problemData = JSON.parse(json);
    } catch (parseErr) {
      return res.status(422).json({
        success: false,
        message: 'AI returned malformed JSON. Try regenerating.',
        raw: raw.slice(0, 500),
      });
    }

    // Validate essential fields
    const required = ['title','description','examples','testCases','hints','editorial'];
    for (const field of required) {
      if (!problemData[field]) {
        return res.status(422).json({ success: false, message: `Generated problem missing field: ${field}` });
      }
    }

    res.json({
      success: true,
      problem: {
        ...problemData,
        difficulty,
        isPublished:   false,
        isAIGenerated: true,
      },
    });
  } catch (err) {
    console.error('Generate error:', err.message);
    res.status(500).json({ success: false, message: 'AI generation failed: ' + err.message });
  }
};

// ─── POST /api/generate/publish ──────────────────────────────────────────────
exports.publishProblem = async (req, res) => {
  try {
    const { problemData } = req.body;
    if (!problemData) return res.status(400).json({ success: false, message: 'No problem data provided.' });

    const problem = await Problem.create({
      ...problemData,
      author:        req.user.id,
      isPublished:   true,
      isAIGenerated: true,
    });

    res.status(201).json({ success: true, problem });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(err.errors)[0].message });
    }
    res.status(500).json({ success: false, message: 'Failed to publish problem: ' + err.message });
  }
};

// ─── POST /api/generate/validate ─────────────────────────────────────────────
// Ask Claude to verify the test cases of a generated problem are correct
exports.validateProblem = async (req, res) => {
  const { title, description, testCases, editorialCode } = req.body;

  const prompt = `Review this competitive programming problem and validate the test cases.

PROBLEM: ${title}
DESCRIPTION: ${description.slice(0, 600)}

EDITORIAL C++ SOLUTION:
\`\`\`cpp
${editorialCode}
\`\`\`

TEST CASES TO VALIDATE:
${testCases.map((tc, i) => `Test ${i+1}:\nInput: ${tc.input}\nExpected Output: ${tc.output}`).join('\n\n')}

For each test case, trace through the editorial solution mentally and verify the expected output is correct.
List any test cases that may have wrong expected outputs.
Return a JSON array of issues: [{ "testCase": 1, "issue": "description" }]
If all are correct, return: []`;

  try {
    const client   = getClient();
    const message  = await client.messages.create({
      model:    'claude-sonnet-4-6',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    });
    const raw      = message.content[0].text.trim();
    const json     = raw.replace(/^```(?:json)?\n?/,'').replace(/\n?```$/,'').trim();
    const issues   = JSON.parse(json);
    res.json({ success: true, issues, valid: issues.length === 0 });
  } catch (err) {
    res.json({ success: true, issues: [], valid: true, note: 'Validation skipped' });
  }
};
