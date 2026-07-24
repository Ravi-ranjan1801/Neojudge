const mongoose = require('mongoose');

const csSchema = new mongoose.Schema({
  contest:       { type: mongoose.Schema.Types.ObjectId, ref: 'Contest',  required: true },
  user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User',     required: true },
  problem:       { type: mongoose.Schema.Types.ObjectId, ref: 'Problem',  required: true },
  problemLabel:  { type: String, default: 'A' },
  code:          { type: String, required: true },
  language:      { type: String, enum: ['cpp','python','java','javascript','c'], required: true },
  verdict:       { type: String, enum: ['Pending','Accepted','Wrong Answer','Time Limit Exceeded','Memory Limit Exceeded','Runtime Error','Compilation Error'], default: 'Pending' },
  executionTime: Number,
  memoryUsed:    Number,
  isVirtual:     { type: Boolean, default: false },
  attemptNumber: { type: Number, default: 1 },
  submittedAt:   { type: Date, default: Date.now },
});

csSchema.index({ contest: 1, user: 1, problem: 1 });
csSchema.index({ contest: 1, submittedAt: -1 });

module.exports = mongoose.model('ContestSubmission', csSchema);
