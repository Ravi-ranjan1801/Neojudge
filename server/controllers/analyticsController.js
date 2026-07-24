const mongoose   = require('mongoose');
const User       = require('../models/User');
const Problem    = require('../models/Problem');
const Submission = require('../models/Submission');

// GET /api/analytics/me
exports.getMyAnalytics = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // ── 1. Submission heatmap: past 365 days ─────────────────────────
    const yearAgo = new Date();
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);

    const heatmap = await Submission.aggregate([
      { $match: { user: userId, submittedAt: { $gte: yearAgo } } },
      { $group: {
          _id:      { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
          count:    { $sum: 1 },
          accepted: { $sum: { $cond: [{ $eq: ['$verdict','Accepted'] }, 1, 0] } },
      }},
      { $sort: { _id: 1 } },
    ]);

    // ── 2. Tag mastery ───────────────────────────────────────────────
    const [userDoc, allProblems] = await Promise.all([
      User.findById(req.user.id).populate('solvedProblems.problem', 'tags difficulty'),
      Problem.find({ isPublished: true }).select('tags'),
    ]);

    const tagTotals = {};
    allProblems.forEach(p => p.tags.forEach(t => { tagTotals[t] = (tagTotals[t] || 0) + 1; }));

    const tagSolved = {};
    (userDoc.solvedProblems || []).forEach(sp => {
      if (sp.problem) sp.problem.tags.forEach(t => { tagSolved[t] = (tagSolved[t] || 0) + 1; });
    });

    const tagMastery = Object.keys(tagTotals)
      .map(tag => ({
        tag,
        solved:     tagSolved[tag] || 0,
        total:      tagTotals[tag],
        percentage: Math.round(((tagSolved[tag] || 0) / tagTotals[tag]) * 100),
      }))
      .sort((a, b) => b.solved - a.solved)
      .slice(0, 10);

    // ── 3. Language distribution ──────────────────────────────────────
    const languageStats = await Submission.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$language', count: { $sum: 1 } } },
      { $sort:  { count: -1 } },
    ]);

    // ── 4. Verdict distribution ───────────────────────────────────────
    const verdictStats = await Submission.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$verdict', count: { $sum: 1 } } },
    ]);

    // ── 5. Recent submissions ─────────────────────────────────────────
    const recentSubmissions = await Submission.find({ user: req.user.id })
      .populate('problem', 'title slug difficulty')
      .sort({ submittedAt: -1 })
      .limit(10)
      .select('verdict language submittedAt executionTime problem');

    // ── 6. Rating history (placeholder with realistic shape if empty) ─
    let ratingHistory = userDoc.ratingHistory || [];
    if (!ratingHistory.length) {
      ratingHistory = [{ rating: userDoc.rating || 1200, date: userDoc.createdAt }];
    }

    // ── 7. Difficulty over time (grouped by month) ───────────────────
    const difficultyOverTime = await Submission.aggregate([
      { $match: { user: userId, verdict: 'Accepted' } },
      { $lookup: { from: 'problems', localField: 'problem', foreignField: '_id', as: 'prob' } },
      { $unwind: '$prob' },
      { $group: {
          _id: {
            month:      { $month: '$submittedAt' },
            year:       { $year:  '$submittedAt' },
            difficulty: '$prob.difficulty',
          },
          count: { $sum: 1 },
      }},
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const user = await User.findById(req.user.id).select('stats rating ratingHistory streak username email');

    res.json({
      success: true,
      analytics: {
        heatmap,
        tagMastery,
        languageStats,
        verdictStats,
        recentSubmissions,
        ratingHistory,
        difficultyOverTime,
        user,
      },
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics.' });
  }
};

// GET /api/analytics/leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = '' } = req.query;
    const skip   = (Number(page) - 1) * Number(limit);
    const filter = search ? { username: { $regex: search, $options: 'i' } } : {};

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('username rating stats streak createdAt')
        .sort({ rating: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    const ranked = users.map((u, i) => ({
      rank:           skip + i + 1,
      username:       u.username,
      rating:         u.rating,
      solved:         (u.stats?.easy||0)+(u.stats?.medium||0)+(u.stats?.hard||0)+(u.stats?.expert||0),
      streak:         u.streak?.current || 0,
      acceptanceRate: u.stats?.totalSubmissions
                        ? Math.round((u.stats.acceptedSubmissions / u.stats.totalSubmissions) * 100)
                        : 0,
    }));

    res.json({ success: true, users: ranked, total, totalPages: Math.ceil(total / Number(limit)) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch leaderboard.' });
  }
};

// GET /api/analytics/platform
exports.getPlatformStats = async (req, res) => {
  try {
    const [totalUsers, totalProblems, totalSubmissions, totalAccepted] = await Promise.all([
      User.countDocuments(),
      Problem.countDocuments({ isPublished: true }),
      Submission.countDocuments(),
      Submission.countDocuments({ verdict: 'Accepted' }),
    ]);
    res.json({ success: true, stats: { totalUsers, totalProblems, totalSubmissions, totalAccepted } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch platform stats.' });
  }
};
