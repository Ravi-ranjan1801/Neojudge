const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
  problem:  { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  code:     { type: String, required: true, maxlength: 65536 },
  language: { type: String, enum: ['cpp','python','java','javascript','c'], required: true },
  verdict:  { type: String, enum: ['Pending','Accepted','Wrong Answer','Time Limit Exceeded','Memory Limit Exceeded','Runtime Error','Compilation Error'], default: 'Pending' },
  executionTime:    Number,
  memoryUsed:       Number,
  testCasesPassed:  { type: Number, default: 0 },
  totalTestCases:   { type: Number, default: 0 },
  compilerOutput:   String,
  stderr:           String,
  aiAnalysis: {
    timeComplexity:  String,
    spaceComplexity: String,
    approach:        String,
    approachCategory: { type: String, enum: ['brute-force','greedy','dynamic-programming','divide-and-conquer','backtracking','graph','math','binary-search','two-pointer','sliding-window','other'] },
    suggestions:     [String],
    edgeCasesFound:  [String],
    codeQualityScore: Number,
    isOptimal:        Boolean,
    analysisText:     String,
    generatedAt:      Date,
  },
  submittedAt: { type: Date, default: Date.now },
});

submissionSchema.index({ user: 1, submittedAt: -1 });
submissionSchema.index({ problem: 1, verdict: 1 });
submissionSchema.index({ user: 1, problem: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
