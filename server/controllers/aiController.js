const Anthropic = require('@anthropic-ai/sdk');

const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
};

const streamToSSE = async (res, stream) => {
  res.setHeader('Content-Type','text/event-stream');
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('Connection','keep-alive');
  res.setHeader('X-Accel-Buffering','no');
  for await (const event of stream) {
    if (event.type==='content_block_delta' && event.delta.type==='text_delta') {
      res.write(`data: ${JSON.stringify({ delta:{ text:event.delta.text } })}\n\n`);
    }
  }
  res.write('data: [DONE]\n\n');
  res.end();
};

// ─── POST /api/ai/hint ────────────────────────────────────────────────────────
exports.getHint = async (req, res) => {
  const { problemTitle, problemDescription, code, language, hintLevel=1 } = req.body;
  const levels = {
    1:'a very gentle nudge — the algorithmic concept only, no specifics',
    2:'a moderate hint — name the technique and explain why it applies here',
    3:'a direct hint — the exact algorithm step by step, no code',
  };
  const prompt = `You are an expert CP tutor helping a stuck student.
PROBLEM: ${problemTitle}
DESCRIPTION: ${problemDescription?.slice(0,600)}
${code ? `STUDENT CODE (${language}):\n\`\`\`${language}\n${code}\n\`\`\`` : 'No code written yet.'}
Give ${levels[hintLevel]||levels[1]}. Max 3 sentences. Never give the full solution. Be Socratic and encouraging.`;
  try {
    const client = getClient();
    const stream = await client.messages.stream({ model:'claude-sonnet-4-6', max_tokens:300, messages:[{role:'user',content:prompt}] });
    await streamToSSE(res, stream);
  } catch(err) { if(!res.headersSent) res.status(500).json({ success:false, message:err.message }); }
};

// ─── POST /api/ai/analyze ─────────────────────────────────────────────────────
exports.analyzeCode = async (req, res) => {
  const { problemTitle, problemDescription, code, language, verdict } = req.body;
  if (!code) return res.status(400).json({ success:false, message:'No code provided.' });
  const prompt = `Expert code reviewer analyzing a CP submission.
PROBLEM: ${problemTitle}
DESCRIPTION: ${problemDescription?.slice(0,500)}
CODE (${language}):
\`\`\`${language}
${code}
\`\`\`
${verdict?`VERDICT: ${verdict}`:''}

Provide technical analysis:
**⏱ Time Complexity:** Big-O with explanation.
**💾 Space Complexity:** Big-O with explanation.
**🧠 Pattern:** Algorithm category (e.g. Two Pointer, DP, BFS).
**✅ Strengths:** What's good about this code.
**⚠️ Issues:** Bugs, edge cases missed, or performance problems.
**🎯 Optimal?** If not, what's the better approach and complexity?
Use markdown.`;
  try {
    const client = getClient();
    const stream = await client.messages.stream({ model:'claude-sonnet-4-6', max_tokens:800, messages:[{role:'user',content:prompt}] });
    await streamToSSE(res, stream);
  } catch(err) { if(!res.headersSent) res.status(500).json({ success:false, message:err.message }); }
};

// ─── POST /api/ai/editorial ───────────────────────────────────────────────────
exports.getEditorial = async (req, res) => {
  const { problemTitle, problemDescription } = req.body;
  const prompt = `World-class CP coach writing a complete editorial.
PROBLEM: ${problemTitle}
DESCRIPTION: ${problemDescription}

## 💡 Key Insight
Core observation unlocking this problem.

## Approach 1: Brute Force
Naive approach, complexity, why it's too slow.

## Approach 2: Optimal Solution
Step-by-step explanation, proof of correctness, complexity.

## Implementation Tips
Edge cases, code patterns, gotchas.

## C++ Solution
\`\`\`cpp
// Complete optimal solution with comments
\`\`\`
Use markdown. Be educational.`;
  try {
    const client = getClient();
    const stream = await client.messages.stream({ model:'claude-sonnet-4-6', max_tokens:1200, messages:[{role:'user',content:prompt}] });
    await streamToSSE(res, stream);
  } catch(err) { if(!res.headersSent) res.status(500).json({ success:false, message:err.message }); }
};

// ─── POST /api/ai/tle-predict ─────────────────────────────────────────────────
exports.predictTLE = async (req, res) => {
  const { code, language, constraints, timeLimit=1000 } = req.body;
  if (!code) return res.status(400).json({ success:false, message:'No code provided.' });

  const prompt = `You are a competitive programming judge analyzing whether this solution will pass within time limits.

PROBLEM CONSTRAINTS:
${constraints || 'Unknown constraints'}

TIME LIMIT: ${timeLimit}ms

CODE (${language}):
\`\`\`${language}
${code}
\`\`\`

Analyze PRECISELY and return ONLY valid JSON (no markdown):
{
  "timeComplexity": "O(?) — exact expression",
  "spaceComplexity": "O(?)",
  "loops": [
    { "line": "describe loop", "complexity": "O(?)", "note": "what drives this" }
  ],
  "worstCaseOps": "For the given constraints, approximately X operations (show calculation)",
  "opsPerSecond": "C++ handles ~10^8-10^9 ops/sec",
  "tleProbability": "HIGH|MEDIUM|LOW|SAFE",
  "bottleneck": "the specific section causing potential TLE",
  "recommendation": "concrete fix to avoid TLE",
  "optimizedComplexity": "what the optimal solution would be",
  "verdict": "WILL_TLE|MIGHT_TLE|SHOULD_PASS|DEFINITELY_PASSES"
}`;

  try {
    const client = getClient();
    const msg    = await client.messages.create({ model:'claude-sonnet-4-6', max_tokens:700, messages:[{role:'user',content:prompt}] });
    const raw    = msg.content[0].text.trim().replace(/^```(?:json)?\n?/,'').replace(/\n?```$/,'').trim();
    const result = JSON.parse(raw);
    res.json({ success:true, result });
  } catch(err) {
    res.status(500).json({ success:false, message:'TLE prediction failed: '+err.message });
  }
};

// ─── POST /api/ai/convert (streaming) ────────────────────────────────────────
exports.convertCode = async (req, res) => {
  const { code, fromLang, toLang } = req.body;
  if (!code || !fromLang || !toLang) return res.status(400).json({ success:false, message:'Missing fields.' });

  const prompt = `Convert this ${fromLang} competitive programming solution to ${toLang}.

SOURCE (${fromLang}):
\`\`\`${fromLang}
${code}
\`\`\`

Requirements:
- Maintain the EXACT same algorithm and logic
- Use idiomatic ${toLang} style and best practices
- Handle I/O correctly for the target language
- Add a brief comment for any non-obvious translation choices
- Ensure the same time/space complexity

Return ONLY the converted code in a \`\`\`${toLang} code block. No explanation outside the block.`;

  try {
    const client = getClient();
    const stream = await client.messages.stream({ model:'claude-sonnet-4-6', max_tokens:800, messages:[{role:'user',content:prompt}] });
    await streamToSSE(res, stream);
  } catch(err) { if(!res.headersSent) res.status(500).json({ success:false, message:err.message }); }
};
