const jwt  = require('jsonwebtoken');
const User = require('../models/User');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const sendToken = (user, statusCode, res) => {
  const token = signToken(user._id);
  user.password = undefined;
  res.status(statusCode).json({ success: true, token, user });
};

exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ success: false, message: 'Please provide username, email, and password.' });
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      const field = existing.email === email ? 'Email' : 'Username';
      return res.status(409).json({ success: false, message: `${field} already taken.` });
    }
    const user = await User.create({ username, email, password });
    sendToken(user, 201, res);
  } catch (err) {
    if (err.name === 'ValidationError') {
      const msg = Object.values(err.errors).map(e => e.message)[0];
      return res.status(400).json({ success: false, message: msg });
    }
    res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password)))
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    sendToken(user, 200, res);
  } catch {
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('solvedProblems.problem', 'title slug difficulty problemNumber')
      .populate('attemptedProblems', 'title slug difficulty');
    res.status(200).json({ success: true, user });
  } catch {
    res.status(500).json({ success: false, message: 'Could not fetch user data.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { bio, github, codeforces, leetcode } = req.body;
    const updated = await User.findByIdAndUpdate(req.user.id, { bio, github, codeforces, leetcode }, { new: true });
    res.status(200).json({ success: true, user: updated });
  } catch {
    res.status(500).json({ success: false, message: 'Could not update profile.' });
  }
};
