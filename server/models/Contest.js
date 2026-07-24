const mongoose = require('mongoose');

const problemEntrySchema = new mongoose.Schema({
  problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  label:   { type: String, default: 'A' },   // A, B, C …
  points:  { type: Number, default: 100 },
  order:   { type: Number, default: 0 },
});

const solvedEntrySchema = new mongoose.Schema({
  problem:       { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
  label:         String,
  solvedAt:      Date,
  wrongAttempts: { type: Number, default: 0 },
  penalty:       { type: Number, default: 0 },  // minutes
  points:        { type: Number, default: 0 },
});

const leaderboardEntrySchema = new mongoose.Schema({
  user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  username:      String,
  totalSolved:   { type: Number, default: 0 },
  totalPenalty:  { type: Number, default: 0 },
  totalPoints:   { type: Number, default: 0 },
  rank:          { type: Number, default: 0 },
  solvedProblems:[solvedEntrySchema],
  isVirtual:     { type: Boolean, default: false },
  lastUpdated:   { type: Date, default: Date.now },
});

const ratingChangeSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  username:  String,
  oldRating: Number,
  newRating: Number,
  change:    Number,
});

const contestSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  startTime:   { type: Date, required: true },
  endTime:     { type: Date, required: true },
  duration:    { type: Number }, // minutes, computed from start/end
  status: {
    type: String,
    enum: ['draft','upcoming','active','ended'],
    default: 'upcoming',
  },
  type: {
    type: String,
    enum: ['icpc','rated','educational','unrated'],
    default: 'icpc',
  },
  isRated:     { type: Boolean, default: true },
  problems:    [problemEntrySchema],
  participants:[{
    user:             { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    registeredAt:     { type: Date, default: Date.now },
    isVirtual:        { type: Boolean, default: false },
    virtualStartTime: Date,
  }],
  leaderboard:   [leaderboardEntrySchema],
  ratingChanges: [ratingChangeSchema],
  createdBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt:     { type: Date, default: Date.now },
});

// Virtual: derive status from timestamps
contestSchema.virtual('computedStatus').get(function() {
  const now = new Date();
  if (now < this.startTime) return 'upcoming';
  if (now > this.endTime)   return 'ended';
  return 'active';
});

contestSchema.pre('save', function(next) {
  if (this.startTime && this.endTime)
    this.duration = Math.round((this.endTime - this.startTime) / 60000);
  next();
});

contestSchema.set('toJSON', { virtuals: true });
contestSchema.index({ startTime: 1 });
contestSchema.index({ status: 1 });

module.exports = mongoose.model('Contest', contestSchema);
