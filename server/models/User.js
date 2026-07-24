const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 20, match: [/^[a-zA-Z0-9_]+$/, 'Letters, numbers, underscores only'] },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role:     { type: String, enum: ['user','admin'], default: 'user' },
  rating:   { type: Number, default: 1200 },
  ratingHistory: [{ rating: Number, change: Number, contestId: mongoose.Schema.Types.ObjectId, date: { type: Date, default: Date.now } }],
  solvedProblems:   [{ problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }, language: String, solvedAt: { type: Date, default: Date.now } }],
  attemptedProblems:[{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
  stats: {
    easy:   { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard:   { type: Number, default: 0 },
    expert: { type: Number, default: 0 },
    totalSubmissions:    { type: Number, default: 0 },
    acceptedSubmissions: { type: Number, default: 0 },
  },
  streak: { current: { type: Number, default: 0 }, longest: { type: Number, default: 0 }, lastActive: Date },
  bio: { type: String, maxlength: 200 },
  github: String, codeforces: String, leetcode: String, avatar: String,
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.virtual('acceptanceRate').get(function() {
  if (!this.stats.totalSubmissions) return 0;
  return Math.round((this.stats.acceptedSubmissions / this.stats.totalSubmissions) * 100);
});
userSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('User', userSchema);
