const mongoose       = require('mongoose');
const Contest        = require('../models/Contest');
const ContestSub     = require('../models/ContestSubmission');
const Problem        = require('../models/Problem');
const User           = require('../models/User');
const { calculateRatingChanges, sortLeaderboard } = require('../utils/elo');
const axios          = require('axios');

const JUDGE0_URL  = process.env.JUDGE0_API_URL  || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_KEY  = process.env.JUDGE0_API_KEY   || '';
const JUDGE0_LANG = { cpp:54, python:71, java:62, javascript:63, c:50 };

// ─── helpers ──────────────────────────────────────────────────────────────────
const computeStatus = (c) => {
  const now = new Date();
  if (now < c.startTime) return 'upcoming';
  if (now > c.endTime)   return 'ended';
  return 'active';
};

const runOnJudge0 = async (code, langId, stdin, tlSec, mlKB) => {
  if (!JUDGE0_KEY) {
    // Mock: always AC
    return { status: { id:3, description:'Accepted' }, time:'0.05', memory:1024, stdout: stdin };
  }
  const headers = {
    'Content-Type':'application/json',
    'X-RapidAPI-Key':  JUDGE0_KEY,
    'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com',
  };
  const { data: { token } } = await axios.post(
    `${JUDGE0_URL}/submissions?base64_encoded=false&wait=false`,
    { source_code:code, language_id:langId, stdin:stdin||'', cpu_time_limit:tlSec, memory_limit:mlKB },
    { headers }
  );
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 500));
    const { data } = await axios.get(`${JUDGE0_URL}/submissions/${token}?base64_encoded=false`, { headers });
    if (data.status?.id > 2) return data;
  }
  return { status:{ id:5, description:'Time Limit Exceeded' } };
};

const mapVerdict = (status) => {
  const id = status?.id;
  if (id===3)  return 'Accepted';
  if (id===4)  return 'Wrong Answer';
  if (id===5)  return 'Time Limit Exceeded';
  if (id===6)  return 'Compilation Error';
  if (id===15) return 'Memory Limit Exceeded';
  if ([7,8,9,10,11,12].includes(id)) return 'Runtime Error';
  return 'Wrong Answer';
};

const rebuildLeaderboard = (contest) => {
  const sorted = sortLeaderboard(contest.leaderboard);
  sorted.forEach((e, i) => { e.rank = i + 1; });
  contest.leaderboard = sorted;
};

// ─── GET /api/contests ───────────────────────────────────────────────────────
exports.getContests = async (req, res) => {
  try {
    const contests = await Contest.find()
      .select('title description startTime endTime type isRated participants leaderboard problems')
      .sort({ startTime: -1 })
      .populate('problems.problem', 'title difficulty');

    const enriched = contests.map(c => ({
      ...c.toJSON(),
      status:           computeStatus(c),
      participantCount: c.participants.filter(p => !p.isVirtual).length,
      problemCount:     c.problems.length,
    }));

    res.json({ success: true, contests: enriched });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to fetch contests.' });
  }
};

// ─── GET /api/contests/:id ───────────────────────────────────────────────────
exports.getContest = async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id)
      .populate('problems.problem')
      .populate('leaderboard.user', 'username');

    if (!contest) return res.status(404).json({ success:false, message:'Contest not found.' });

    const status = computeStatus(contest);
    // Don't reveal problems before contest starts (unless admin)
    const isAdmin = req.user?.role === 'admin';
    const problems = (status === 'upcoming' && !isAdmin) ? [] : contest.problems;

    // Is current user registered?
    let isRegistered = false, myEntry = null;
    if (req.user) {
      const p = contest.participants.find(p => p.user?.toString() === req.user.id);
      isRegistered = !!p;
      myEntry = contest.leaderboard.find(e => e.user?.toString() === req.user.id) || null;
    }

    res.json({
      success: true,
      contest: {
        ...contest.toJSON(),
        status,
        problems,
        isRegistered,
        myEntry,
      },
    });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to fetch contest.' });
  }
};

// ─── POST /api/contests/:id/register ─────────────────────────────────────────
exports.registerForContest = async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ success:false, message:'Contest not found.' });

    const status = computeStatus(contest);
    if (status === 'ended') return res.status(400).json({ success:false, message:'Contest has ended.' });

    const already = contest.participants.find(p => p.user?.toString() === req.user.id && !p.isVirtual);
    if (already) return res.status(409).json({ success:false, message:'Already registered.' });

    contest.participants.push({ user: req.user.id, registeredAt: new Date(), isVirtual: false });

    // Add leaderboard entry
    const hasEntry = contest.leaderboard.find(e => e.user?.toString() === req.user.id && !e.isVirtual);
    if (!hasEntry) {
      contest.leaderboard.push({
        user: req.user.id, username: req.user.username,
        totalSolved:0, totalPenalty:0, totalPoints:0, solvedProblems:[], isVirtual:false,
      });
    }

    await contest.save();
    res.json({ success:true, message:'Registered successfully!' });
  } catch (err) {
    res.status(500).json({ success:false, message:'Registration failed.' });
  }
};

// ─── POST /api/contests/:id/virtual ──────────────────────────────────────────
exports.startVirtual = async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ success:false, message:'Not found.' });
    if (computeStatus(contest) !== 'ended')
      return res.status(400).json({ success:false, message:'Virtual mode is only for ended contests.' });

    const already = contest.participants.find(p => p.user?.toString() === req.user.id && p.isVirtual);
    if (already) return res.json({ success:true, virtualStart: already.virtualStartTime, message:'Virtual already started.' });

    const virtualStartTime = new Date();
    contest.participants.push({ user:req.user.id, registeredAt:virtualStartTime, isVirtual:true, virtualStartTime });
    contest.leaderboard.push({
      user:req.user.id, username:req.user.username,
      totalSolved:0, totalPenalty:0, totalPoints:0, solvedProblems:[], isVirtual:true,
    });
    await contest.save();
    res.json({ success:true, virtualStart: virtualStartTime });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to start virtual contest.' });
  }
};

// ─── POST /api/contests/:id/submit ───────────────────────────────────────────
exports.submitToContest = async (req, res) => {
  const { code, language, problemId, isVirtual = false } = req.body;

  try {
    const contest = await Contest.findById(req.params.id);
    if (!contest) return res.status(404).json({ success:false, message:'Contest not found.' });

    const status = computeStatus(contest);
    const participant = contest.participants.find(
      p => p.user?.toString() === req.user.id && p.isVirtual === isVirtual
    );
    if (!participant) return res.status(403).json({ success:false, message:'Not registered for this contest.' });
    if (!isVirtual && status !== 'active')
      return res.status(400).json({ success:false, message:`Contest is ${status}.` });

    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ success:false, message:'Problem not found.' });

    const probEntry = contest.problems.find(p => p.problem.toString() === problemId.toString());
    if (!probEntry) return res.status(400).json({ success:false, message:'Problem not in contest.' });

    // Count prior attempts
    const priorSubs = await ContestSub.countDocuments({
      contest: contest._id, user: req.user.id, problem: problemId, isVirtual,
    });

    // Create pending submission
    const sub = await ContestSub.create({
      contest: contest._id, user: req.user.id,
      problem: problemId, problemLabel: probEntry.label,
      code, language, verdict:'Pending', isVirtual,
      attemptNumber: priorSubs + 1,
    });

    // Evaluate against hidden test cases
    const langId = JUDGE0_LANG[language] || 54;
    let finalVerdict = 'Accepted';
    let lastResult   = null;

    for (const tc of problem.testCases) {
      const result  = await runOnJudge0(code, langId, tc.input, problem.timeLimit/1000, problem.memoryLimit*1024);
      const verdict = mapVerdict(result.status);
      if (verdict === 'Accepted') {
        const actual   = (result.stdout||'').trim();
        const expected = tc.output.trim();
        if (actual !== expected) { finalVerdict = 'Wrong Answer'; lastResult = result; break; }
      } else { finalVerdict = verdict; lastResult = result; break; }
      lastResult = result;
    }

    await sub.updateOne({
      verdict: finalVerdict,
      executionTime: parseFloat(lastResult?.time||0)*1000,
      memoryUsed: lastResult?.memory||0,
    });
    sub.verdict = finalVerdict;

    // ── Update leaderboard entry ──────────────────────────────────────────────
    let lbEntry = contest.leaderboard.find(
      e => e.user?.toString() === req.user.id && e.isVirtual === isVirtual
    );

    if (lbEntry) {
      const alreadySolved = lbEntry.solvedProblems.find(
        sp => sp.problem.toString() === problemId.toString()
      );

      if (!alreadySolved && finalVerdict === 'Accepted') {
        // Compute penalty
        const contestStart = isVirtual ? participant.virtualStartTime : contest.startTime;
        const minutesSinceStart = Math.floor((new Date() - contestStart) / 60000);
        const wrongBefore = await ContestSub.countDocuments({
          contest: contest._id, user: req.user.id,
          problem: problemId, isVirtual,
          verdict: { $ne: 'Accepted' },
          submittedAt: { $lt: sub.submittedAt },
        });
        const penalty = minutesSinceStart + wrongBefore * 20;

        lbEntry.solvedProblems.push({
          problem: problemId, label: probEntry.label,
          solvedAt: new Date(), wrongAttempts: wrongBefore,
          penalty, points: probEntry.points,
        });
        lbEntry.totalSolved  += 1;
        lbEntry.totalPenalty += penalty;
        lbEntry.totalPoints  += probEntry.points;
        lbEntry.lastUpdated   = new Date();

        rebuildLeaderboard(contest);
        await contest.save();

        // Emit Socket.io event
        try {
          const { getIO } = require('../socket');
          const io = getIO();
          io.to(`contest:${contest._id}`).emit('leaderboard_update', contest.leaderboard);
          io.to(`contest:${contest._id}`).emit('new_submission', {
            username: req.user.username,
            problemLabel: probEntry.label,
            verdict: finalVerdict,
            timestamp: new Date(),
          });
        } catch {}
      } else if (alreadySolved && finalVerdict !== 'Accepted') {
        alreadySolved.wrongAttempts += 1;
        await contest.save();
      } else if (!alreadySolved && finalVerdict !== 'Accepted') {
        await contest.save();
      }
    }

    res.json({ success:true, submission: sub });
  } catch (err) {
    console.error('Contest submit error:', err.message);
    res.status(500).json({ success:false, message:'Submission failed: '+err.message });
  }
};

// ─── GET /api/contests/:id/my-submissions ────────────────────────────────────
exports.getMySubmissions = async (req, res) => {
  try {
    const subs = await ContestSub.find({
      contest: req.params.id, user: req.user.id,
    }).select('-code').sort({ submittedAt: -1 });
    res.json({ success:true, submissions: subs });
  } catch {
    res.status(500).json({ success:false, message:'Failed.' });
  }
};

// ─── POST /api/contests (admin) ───────────────────────────────────────────────
exports.createContest = async (req, res) => {
  try {
    const { title, description, startTime, endTime, type, isRated, problems } = req.body;
    const problemEntries = (problems||[]).map((p, i) => ({
      problem: p.id, label: String.fromCharCode(65+i), points: p.points||100, order: i,
    }));
    const contest = await Contest.create({
      title, description, startTime, endTime, type, isRated, problems: problemEntries,
      createdBy: req.user.id,
    });
    res.status(201).json({ success:true, contest });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to create contest: '+err.message });
  }
};

// ─── POST /api/contests/:id/end (admin) ──────────────────────────────────────
exports.endContest = async (req, res) => {
  try {
    const contest = await Contest.findById(req.params.id)
      .populate('leaderboard.user','username rating');
    if (!contest) return res.status(404).json({ success:false, message:'Not found.' });
    if (computeStatus(contest) !== 'ended')
      return res.status(400).json({ success:false, message:'Contest has not ended yet.' });
    if (contest.ratingChanges?.length)
      return res.json({ success:true, message:'Ratings already applied.', ratingChanges: contest.ratingChanges });

    if (!contest.isRated) return res.json({ success:true, message:'Unrated contest.' });

    // Build participant list for ELO
    const realEntries = contest.leaderboard.filter(e => !e.isVirtual);
    const participants = realEntries.map(e => ({
      userId:   e.user._id,
      username: e.user.username,
      rating:   e.user.rating,
      rank:     e.rank,
    }));

    const changes = calculateRatingChanges(participants);

    // Apply rating changes
    await Promise.all(changes.map(ch =>
      User.findByIdAndUpdate(ch.userId, {
        $inc: { rating: ch.change },
        $push: { ratingHistory: {
          rating: ch.newRating, change: ch.change,
          contestId: contest._id, date: new Date(),
        }},
      })
    ));

    contest.ratingChanges = changes;
    contest.status = 'ended';
    await contest.save();

    res.json({ success:true, ratingChanges: changes });
  } catch (err) {
    res.status(500).json({ success:false, message:'Failed to finalize contest: '+err.message });
  }
};
