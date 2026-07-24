const Problem    = require('../models/Problem');
const Submission = require('../models/Submission');
const User       = require('../models/User');

exports.getProblems = async (req, res) => {
  try {
    const { difficulty, tags, search, page = 1, limit = 20, sort = 'problemNumber' } = req.query;
    const filter = { isPublished: true };
    if (difficulty) filter.difficulty = difficulty;
    if (tags)       filter.tags = { $in: tags.split(',') };
    if (search)     filter.title = { $regex: search, $options: 'i' };
    const skip = (Number(page) - 1) * Number(limit);
    const [problems, total] = await Promise.all([
      Problem.find(filter)
        .select('title slug problemNumber difficulty tags totalSubmissions acceptedSubmissions timeLimit memoryLimit')
        .sort(sort).skip(skip).limit(Number(limit)),
      Problem.countDocuments(filter),
    ]);

    let solvedIds = new Set(), attemptedIds = new Set();
    if (req.user) {
      const u = await User.findById(req.user.id).select('solvedProblems attemptedProblems');
      solvedIds    = new Set(u.solvedProblems.map(s => s.problem.toString()));
      attemptedIds = new Set(u.attemptedProblems.map(p => p.toString()));
    }

    const enriched = problems.map(p => ({
      ...p.toJSON(),
      status: solvedIds.has(p._id.toString()) ? 'solved'
            : attemptedIds.has(p._id.toString()) ? 'attempted' : 'unsolved',
    }));

    res.json({ success: true, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)), problems: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch problems.' });
  }
};

exports.getProblem = async (req, res) => {
  try {
    const problem = await Problem.findOne({ slug: req.params.slug, isPublished: true })
      .select('-testCases').populate('author', 'username');
    if (!problem) return res.status(404).json({ success: false, message: 'Problem not found.' });

    let status = 'unsolved';
    if (req.user) {
      const u = await User.findById(req.user.id).select('solvedProblems attemptedProblems');
      if (u.solvedProblems.some(s => s.problem.toString() === problem._id.toString()))   status = 'solved';
      else if (u.attemptedProblems.some(p => p.toString() === problem._id.toString())) status = 'attempted';
    }
    res.json({ success: true, problem: { ...problem.toJSON(), status } });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch problem.' });
  }
};

exports.createProblem = async (req, res) => {
  try {
    const problem = await Problem.create({ ...req.body, author: req.user.id });
    res.status(201).json({ success: true, problem });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(err.errors)[0].message });
    }
    res.status(500).json({ success: false, message: 'Failed to create problem.' });
  }
};

exports.updateProblem = async (req, res) => {
  try {
    const problem = await Problem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!problem) return res.status(404).json({ success: false, message: 'Problem not found.' });
    res.json({ success: true, problem });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update problem.' });
  }
};

exports.getTags = async (req, res) => {
  try {
    const tags = await Problem.distinct('tags', { isPublished: true });
    res.json({ success: true, tags: tags.sort() });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch tags.' });
  }
};

exports.getProblemSubmissions = async (req, res) => {
  try {
    const subs = await Submission.find({ user: req.user.id, problem: req.params.id })
      .sort({ submittedAt: -1 }).limit(20).select('-code -aiAnalysis');
    res.json({ success: true, submissions: subs });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to fetch submissions.' });
  }
};
