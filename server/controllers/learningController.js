const mongoose   = require('mongoose');
const Anthropic  = require('@anthropic-ai/sdk');
const Problem    = require('../models/Problem');
const User       = require('../models/User');
const Submission = require('../models/Submission');

const getClient = () => {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not configured');
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
};

const stripJSON = (text) =>
  text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();

// ─── GET /api/learning/path ───────────────────────────────────────────────────
exports.getLearningPath = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const user   = await User.findById(req.user.id).select('stats rating username');

    // Tag mastery computation
    const userDoc    = await User.findById(req.user.id).populate('solvedProblems.problem', 'tags difficulty');
    const allProbs   = await Problem.find({ isPublished: true }).select('tags difficulty');

    const tagTotal = {}, tagSolved = {};
    allProbs.forEach(p => p.tags.forEach(t => { tagTotal[t] = (tagTotal[t]||0) + 1; }));
    (userDoc.solvedProblems||[]).forEach(sp => {
      if (sp.problem) sp.problem.tags.forEach(t => { tagSolved[t] = (tagSolved[t]||0) + 1; });
    });

    const tagMastery = Object.entries(tagTotal)
      .map(([tag, total]) => ({
        tag, total, solved: tagSolved[tag]||0,
        pct: Math.round(((tagSolved[tag]||0)/total)*100),
      }))
      .sort((a,b) => a.pct - b.pct);

    const weakTags   = tagMastery.slice(0, 5).map(t => `${t.tag} (${t.pct}% mastered)`);
    const strongTags = tagMastery.slice(-3).map(t => `${t.tag} (${t.pct}% mastered)`);
    const totalSolved= (user.stats?.easy||0)+(user.stats?.medium||0)+(user.stats?.hard||0)+(user.stats?.expert||0);

    const prompt = `You are an elite competitive programming coach. Generate a highly personalized learning roadmap.

STUDENT PROFILE:
- Username: ${user.username}
- Current Rating: ${user.rating}
- Problems Solved: ${totalSolved} (Easy:${user.stats?.easy||0}, Medium:${user.stats?.medium||0}, Hard:${user.stats?.hard||0})
- Weakest Topics: ${weakTags.join(', ')}
- Strongest Topics: ${strongTags.join(', ')}

Generate a 4-week personalized roadmap as VALID JSON ONLY (no markdown):
{
  "currentTier": "one of: Newbie|Pupil|Specialist|Expert|Master|Grandmaster",
  "nextTier": "tier above current",
  "ratingGap": 100,
  "strengths": ["specific strength 1", "specific strength 2"],
  "coreWeakness": "the single most important area to fix",
  "weeklyPlan": [
    {
      "week": 1,
      "theme": "short theme name",
      "focus": "one sentence goal",
      "topics": [
        {
          "name": "Topic Name",
          "whyNow": "specific reason based on their profile",
          "keyInsight": "the core idea to understand",
          "problemTypes": ["pattern 1", "pattern 2"],
          "targetProblems": 5,
          "estimatedHours": 4
        }
      ]
    }
  ],
  "keyInsights": ["personalized insight 1", "personalized insight 2", "personalized insight 3"],
  "practiceStrategy": "1-2 sentence personalized advice"
}`;

    const client = getClient();
    const msg    = await client.messages.create({
      model: 'claude-sonnet-4-6', max_tokens: 2000,
      messages: [{ role:'user', content: prompt }],
    });

    const roadmap = JSON.parse(stripJSON(msg.content[0].text));
    res.json({ success:true, roadmap, tagMastery });
  } catch (err) {
    console.error('Learning path error:', err.message);
    res.status(500).json({ success:false, message: 'Failed to generate learning path: '+err.message });
  }
};

// ─── GET /api/learning/drill ──────────────────────────────────────────────────
exports.getDrillProblems = async (req, res) => {
  try {
    const { tag, limit = 8 } = req.query;
    const userDoc  = await User.findById(req.user.id).select('solvedProblems attemptedProblems');
    const solvedIds= userDoc.solvedProblems.map(s => s.problem.toString());

    // If tag specified: get problems for that tag, unsolved
    const filter = {
      isPublished: true,
      _id: { $nin: solvedIds.map(id => new mongoose.Types.ObjectId(id)) },
    };
    if (tag) filter.tags = tag;

    const problems = await Problem.find(filter)
      .select('title slug difficulty tags problemNumber difficultyRating acceptanceRate totalSubmissions acceptedSubmissions')
      .sort({ difficultyRating: 1 })
      .limit(Number(limit));

    res.json({ success:true, problems });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to get drill problems.' });
  }
};

// ─── GET /api/learning/recommendations ───────────────────────────────────────
exports.getRecommendations = async (req, res) => {
  try {
    const userDoc  = await User.findById(req.user.id).populate('solvedProblems.problem','tags difficulty');
    const user     = await User.findById(req.user.id).select('stats rating');
    const solvedIds= userDoc.solvedProblems.map(s => s.problem?._id?.toString()).filter(Boolean);

    // Tag mastery for context
    const tagSolved = {};
    userDoc.solvedProblems.forEach(sp => {
      if (sp.problem) sp.problem.tags.forEach(t => { tagSolved[t] = (tagSolved[t]||0)+1; });
    });
    const topSolvedTags = Object.entries(tagSolved).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([t])=>t);

    // Candidate problems (unsolved, near user's level)
    const ratingMin = Math.max(800, (user.rating||1200) - 100);
    const ratingMax = (user.rating||1200) + 300;

    const candidates = await Problem.find({
      isPublished: true,
      difficultyRating: { $gte: ratingMin, $lte: ratingMax },
      _id: { $nin: solvedIds.map(id => new mongoose.Types.ObjectId(id)) },
    }).select('_id title difficulty tags difficultyRating').limit(40);

    if (!candidates.length) {
      return res.json({ success:true, recommendations:[] });
    }

    const totalSolved = (user.stats?.easy||0)+(user.stats?.medium||0)+(user.stats?.hard||0);

    const prompt = `You are a CP coach. Select the 8 best practice problems for this student.

STUDENT: Rating ${user.rating}, solved ${totalSolved} problems
STRONGEST TAGS: ${topSolvedTags.join(', ')}

CANDIDATE PROBLEMS:
${candidates.map(p => `ID:${p._id} | "${p.title}" | ${p.difficulty} | ${p.difficultyRating}r | tags:[${p.tags.join(',')}]`).join('\n')}

Return ONLY JSON array of exactly 8 picks:
[
  {
    "problemId": "exact _id from above",
    "title": "exact title",
    "reason": "one sentence: why this problem is perfect for this student right now",
    "priority": "HIGH|MEDIUM|LOW"
  }
]`;

    const client = getClient();
    const msg    = await client.messages.create({
      model:'claude-sonnet-4-6', max_tokens:1000,
      messages:[{ role:'user', content:prompt }],
    });

    let picks = [];
    try {
      picks = JSON.parse(stripJSON(msg.content[0].text));
    } catch { picks = []; }

    // Enrich with full problem data
    const enriched = await Promise.all(
      picks.slice(0,8).map(async pick => {
        const prob = candidates.find(c => c._id.toString() === pick.problemId);
        return prob ? { ...prob.toJSON(), reason: pick.reason, priority: pick.priority } : null;
      })
    );

    res.json({ success:true, recommendations: enriched.filter(Boolean) });
  } catch (err) {
    res.status(500).json({ success:false, message:'Recommendations failed: '+err.message });
  }
};

// ─── POST /api/learning/study-plan (streaming) ────────────────────────────────
exports.generateStudyPlan = async (req, res) => {
  const { goal, weeks = 4, hoursPerWeek = 10 } = req.body;
  if (!goal) return res.status(400).json({ success:false, message:'Goal is required.' });

  const user     = await User.findById(req.user.id).select('stats rating username');
  const totalSolved = (user.stats?.easy||0)+(user.stats?.medium||0)+(user.stats?.hard||0);

  const prompt = `You are an elite CP coach creating a detailed study plan.

STUDENT: ${user.username} | Rating: ${user.rating} | Solved: ${totalSolved} problems
GOAL: ${goal}
DURATION: ${weeks} weeks | ${hoursPerWeek} hours/week

Create a detailed, actionable week-by-week study plan. Be specific about:
- Which exact algorithms/data structures to learn each week
- What types of problems to practice (with difficulty levels)
- Daily schedule suggestions
- How to measure progress
- Common pitfalls to avoid
- Resources and practice strategies

Write in a motivating, coach-like tone. Use markdown headers for each week.`;

  res.setHeader('Content-Type','text/event-stream');
  res.setHeader('Cache-Control','no-cache');
  res.setHeader('Connection','keep-alive');
  res.setHeader('X-Accel-Buffering','no');

  try {
    const client = getClient();
    const stream = await client.messages.stream({
      model:'claude-sonnet-4-6', max_tokens:1500,
      messages:[{ role:'user', content:prompt }],
    });
    for await (const event of stream) {
      if (event.type==='content_block_delta' && event.delta.type==='text_delta') {
        res.write(`data: ${JSON.stringify({ delta:{ text:event.delta.text } })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ success:false, message:err.message });
  }
};

// ─── POST /api/learning/plagiarism ────────────────────────────────────────────
exports.detectPlagiarism = async (req, res) => {
  const { code1, code2, language } = req.body;
  if (!code1 || !code2) return res.status(400).json({ success:false, message:'Two code submissions required.' });

  const prompt = `Analyze these two ${language} solutions for plagiarism/structural similarity.

=== SOLUTION A ===
\`\`\`${language}
${code1.slice(0,2000)}
\`\`\`

=== SOLUTION B ===
\`\`\`${language}
${code2.slice(0,2000)}
\`\`\`

Return ONLY JSON:
{
  "similarityScore": 0-100,
  "verdict": "PLAGIARISM|SUSPICIOUS|INSPIRED|COINCIDENTAL|INDEPENDENT",
  "reasoning": "detailed explanation of findings",
  "matchedSections": [
    { "description": "what matched", "severity": "HIGH|MEDIUM|LOW" }
  ],
  "differences": ["key difference 1", "key difference 2"],
  "conclusion": "one-sentence verdict"
}`;

  try {
    const client = getClient();
    const msg    = await client.messages.create({
      model:'claude-sonnet-4-6', max_tokens:800,
      messages:[{ role:'user', content:prompt }],
    });
    const result = JSON.parse(stripJSON(msg.content[0].text));
    res.json({ success:true, result });
  } catch (err) {
    res.status(500).json({ success:false, message:'Plagiarism check failed: '+err.message });
  }
};
